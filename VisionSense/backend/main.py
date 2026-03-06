from fastapi import FastAPI, Depends, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func
from pydantic import BaseModel
import asyncio
import threading

import cv2
import base64
from typing import List

from database import init_db, get_db, VisitorSession
from cv_engine import process_video_feed

app = FastAPI(title="VisionSense Backend API", description="Orientbell Enterprise CV Analytics Portal")

# Allow Angular Frontend to interact
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, lock down to the frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Consolidated Startup ---
@app.on_event("startup")
async def on_startup():
    print(">>> BACKEND STARTING UP...")
    init_db()
    print(">>> DATABASE INITIALIZED.")
    
    # Capture the actual running loop of Uvicorn
    loop = asyncio.get_running_loop()
    # Start the video processor in a daemon thread
    thread = threading.Thread(target=run_cv_engine, args=(loop,), daemon=True)
    thread.start()
    print(">>> CV THREAD SPAWNED")

# --- Analytical Endpoints for Dashboard ---

@app.get("/api/analytics/summary")
def get_dashboard_summary(db: Session = Depends(get_db)):
    """Returns top-level KPIs for the Dashboard Header."""
    total_visitors = db.query(func.count(func.distinct(VisitorSession.visitor_id))).scalar() or 0
    avg_dwell_time = db.query(func.avg(VisitorSession.dwell_time_seconds)).scalar() or 0.0
    return {
        "total_visitors": total_visitors,
        "average_dwell_time_seconds": round(avg_dwell_time, 2)
    }

@app.get("/api/analytics/zone-popularity")
def get_zone_popularity(db: Session = Depends(get_db)):
    """Returns the total number of visits per Zone to power the Bar Chart / Heatmap."""
    results = db.query(
        VisitorSession.zone, 
        func.count(VisitorSession.id).label('visit_count')
    ).group_by(VisitorSession.zone).all()
    
    return [{"zone": r[0], "visits": r[1]} for r in results]

@app.get("/api/analytics/sentiment-trend")
def get_sentiment_trends(db: Session = Depends(get_db)):
    """Returns sentiment averages mapped to zones."""
    results = db.query(
        VisitorSession.zone,
        func.avg(VisitorSession.sentiment_score).label('avg_score')
    ).filter(VisitorSession.sentiment_score != None).group_by(VisitorSession.zone).all()
    
    return [{"zone": r[0], "average_interest": round(r[1], 2)} for r in results]


# --- WebSocket for Live Video Feed (Future Feature Stub) ---
# We will implement the actual CV generator in the next steps and connect it here.

class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)

    async def broadcast_frame(self, frame_base64: str):
        if not self.active_connections:
            return
            
        print(f">>> BROADCASTING TO {len(self.active_connections)} CLIENTS")
        for connection in self.active_connections:
            try:
                await connection.send_text(frame_base64)
            except Exception as e:
                print(f">>> BROADCAST ERROR: {e}")
                pass

manager = ConnectionManager()

# Bridge to send frames from sync thread to async websocket
class ManagerBridge:
    def __init__(self, websocket_manager, event_loop):
        self.manager = websocket_manager
        self.loop = event_loop
        
    def send_frame(self, b64_frame):
        # Fire and forget the coroutine into the main event loop
        asyncio.run_coroutine_threadsafe(
            self.manager.broadcast_frame(b64_frame), 
            self.loop
        )

# Background Video Processor
def run_cv_engine(main_loop):
    # We don't need a new loop here; we just need to use the main one for bridging
    bridge = ManagerBridge(manager, main_loop)
    # Important: Ensure the path is correct
    process_video_feed(source_path="../data/sample_video.mp4", ws_manager=bridge)
    
# ... startup handled above ...

@app.websocket("/ws/live-feed")
async def websocket_endpoint(websocket: WebSocket):
    """
    The Angular Frontend connects here to receive the latest YOLOv11 annotated frame.
    """
    print(f">>> WEBSOCKET ATTEMPT: {websocket.client}")
    await manager.connect(websocket)
    print(f">>> WEBSOCKET CONNECTED: {websocket.client}")
    try:
        while True:
            # We keep the connection alive.
            data = await websocket.receive_text() 
    except WebSocketDisconnect:
        print(f">>> WEBSOCKET DISCONNECTED: {websocket.client}")
        manager.disconnect(websocket)
