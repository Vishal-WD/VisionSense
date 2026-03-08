import cv2
import numpy as np
import supervision as sv
from ultralytics import YOLO
from deepface import DeepFace
from datetime import datetime
from database import SessionLocal, VisitorSession
import json
import base64

# ==========================================
# 1. Model Initialization
# ==========================================
# Load the pre-trained lightweight YOLOv11 nano model
model = YOLO('yolo11n.pt') 

# Initialize the ByteTrack tracker from Supervision
tracker = sv.ByteTrack()

# Bounding box annotator
box_annotator = sv.BoxAnnotator()
label_annotator = sv.LabelAnnotator()

# ==========================================
# 2. Zone Configuration (load_zones)
# ==========================================
def load_zones(frame_resolution_wh=(1280, 720)):
    """
    Simulates loading blueprint coordinates for the display zones.
    We will create two dummy polygons for this MVP testing phase.
    """
    # Zone 1: Small Tiles Section (Left side of the showroom)
    kitchen_zone_poly = np.array([
        [100, 100], [500, 100], [500, 600], [100, 600]
    ])
    
    # Zone 2: Large Slab Section (Right side of the showroom)
    slab_zone_poly = np.array([
        [700, 100], [1100, 100], [1100, 600], [700, 600]
    ])
    
    zones = {
        "Small_Tiles": sv.PolygonZone(polygon=kitchen_zone_poly),
        "Large_Slabs": sv.PolygonZone(polygon=slab_zone_poly)
    }
    
    annotators = {
        "Small_Tiles": sv.PolygonZoneAnnotator(zone=zones["Small_Tiles"], color=sv.Color.ROBOFLOW),
        "Large_Slabs": sv.PolygonZoneAnnotator(zone=zones["Large_Slabs"], color=sv.Color.ROBOFLOW)
    }
    
    return zones, annotators

# ==========================================
# 3. Staff Filtering (filter_staff)
# ==========================================
def is_staff(frame, bbox):
    """
    Checks the dominant color of the top 30% of the bounding box (shirt area).
    If it matches Orientbell Uniforms (Navy Blue/White), returns True.
    bbox format: [x1, y1, x2, y2]
    """
    x1, y1, x2, y2 = map(int, bbox)
    
    # Prevent out of bounds
    y1, y2 = max(0, y1), min(frame.shape[0], y2)
    x1, x2 = max(0, x1), min(frame.shape[1], x2)
    
    if y2 <= y1 or x2 <= x1: return False

    # Extract top 30% (The Shirt)
    shirt_height = int((y2 - y1) * 0.3)
    if shirt_height == 0: return False
    
    shirt_crop = frame[y1:y1 + shirt_height, x1:x2]
    hsv_shirt = cv2.cvtColor(shirt_crop, cv2.COLOR_BGR2HSV)
    
    # Define Navy Blue Range in HSV
    lower_blue = np.array([100, 150, 0])
    upper_blue = np.array([140, 255, 255])
    
    # Create mask for blue pixels
    mask = cv2.inRange(hsv_shirt, lower_blue, upper_blue)
    
    # Calculate percentage of blue pixels
    blue_ratio = cv2.countNonZero(mask) / (shirt_crop.shape[0] * shirt_crop.shape[1])
    
    # If > 60% of the shirt is blue, flag as staff
    return blue_ratio > 0.60

# ==========================================
# 4. Sentiment Analysis (analyze_sentiment)
# ==========================================
def analyze_sentiment(frame, bbox):
    """
    Crops the face (approximated from the top 20% of bbox) and runs DeepFace 
    to generate an "Interest/Happiness" score.
    """
    x1, y1, x2, y2 = map(int, bbox)
    y1, y2 = max(0, y1), min(frame.shape[0], y2)
    x1, x2 = max(0, x1), min(frame.shape[1], x2)
    
    # Extract Head/Face Region (Top 20%)
    head_height = int((y2 - y1) * 0.2)
    face_crop = frame[y1:y1 + head_height, x1:x2]
    
    try:
        # Enforce face detection off to speed up analysis if YOLO already isolated the person
        result = DeepFace.analyze(face_crop, actions=['emotion'], enforce_detection=False)
        # Deepface returns a list of dicts if multiple faces are found, get the first one
        res = result[0] if isinstance(result, list) else result
        
        # Calculate a pseudo "Interest Score" 
        # (High if happy/surprise, low if angry/sad/neutral)
        emotions = res['emotion']
        interest_score = emotions.get('happy', 0) * 0.6 + emotions.get('surprise', 0) * 0.4
        label = res['dominant_emotion']
        
        return min(round(interest_score, 2), 100.0), label
        
    except Exception as e:
        return None, None

# ==========================================
# 5. Database Synchronization (sync_to_db)
# ==========================================
def sync_to_db(tracker_id, zone_name, start_time, end_time, dwell_seconds, score, label):
    """
    Saves or updates the computed session into the PostgreSQL database.
    """
    tracker_id = int(tracker_id)
    if score is not None:
        score = float(score)
    db = SessionLocal()
    try:
        session_record = db.query(VisitorSession).filter(
            VisitorSession.visitor_id == tracker_id,
            VisitorSession.zone == zone_name,
            VisitorSession.start_time == start_time
        ).first()
        
        if not session_record:
            session_record = VisitorSession(
                visitor_id=tracker_id,
                zone=zone_name,
                start_time=start_time,
                end_time=end_time,
                dwell_time_seconds=dwell_seconds,
                sentiment_score=score,
                sentiment_label=label
            )
            db.add(session_record)
        else:
            session_record.end_time = end_time
            session_record.dwell_time_seconds = dwell_seconds
            if score is not None:
                session_record.sentiment_score = score
                session_record.sentiment_label = label
        db.commit()
    except Exception as e:
        print("DB Sync Error:", e)
        db.rollback()
    finally:
        db.close()

# ==========================================
# 6. Main Video Loop
# ==========================================
def process_video_feed(source_path="data/sample_video.mp4", ws_manager=None):
    """
    Reads the video stream (MP4 or RTSP), processes frames, 
    manages dwell times state, and yields frames for WebSocket.
    """
    cap = cv2.VideoCapture(source_path)
    if not cap.isOpened():
        print(f"Error opening video source: {source_path}")
        return

    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = cap.get(cv2.CAP_PROP_FPS)

    zones, annotators = load_zones((width, height))
    
    # State tracking dictionary -> tracker_id: { 'zone': str, 'start_time': datetime, 'sentiment_checked': bool }
    active_visitors = {}

    while cap.isOpened():
        ret, frame = cap.read()
        if not ret:
            # Loop the video by resetting frame position to 0
            print(">>> VIDEO SOURCE ENDED. LOOPING...")
            cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
            continue

        # 1. Detect (using Class 0: person)
        results = model(frame, classes=[0], verbose=False)[0]
        detections = sv.Detections.from_ultralytics(results)
        
        # Filter detections with low confidence
        detections = detections[detections.confidence > 0.5]
        
        # 2. Track
        detections = tracker.update_with_detections(detections)

        labels = []
        for i in range(len(detections)):
            bbox = detections.xyxy[i]
            class_id = detections.class_id[i]
            tracker_id = detections.tracker_id[i]
            conf = detections.confidence[i]
            
            # Check for Staff uniform
            if is_staff(frame, bbox):
                labels.append(f"#{tracker_id} STAFF")
                continue # Skip tracking analytics for staff
            
            # Identify which polygon zone the center of the bbox is in
            current_zone = None
            for zone_name, zone_poly in zones.items():
                if zone_poly.trigger(detections=sv.Detections(xyxy=np.array([bbox])))[0]:
                    current_zone = zone_name
                    break
            
            # Management logic for Dwell Time
            now = datetime.utcnow()
            label_text = f"#{tracker_id} Custom"
            
            if tracker_id in active_visitors:
                session = active_visitors[tracker_id]
                
                # Check Dwell condition
                if current_zone == session['zone']:
                    dwell_time = (now - session['start_time']).total_seconds()
                    label_text += f" | {int(dwell_time)}s"
                    
                    # Sentiment Analysis Trigger (> 5 seconds constraint)
                    if dwell_time > 5 and not session['sentiment_checked']:
                        score, emo_label = analyze_sentiment(frame, bbox)
                        session['sentiment_score'] = score
                        session['sentiment_label'] = emo_label
                        session['sentiment_checked'] = True
                        sync_to_db(tracker_id, session['zone'], session['start_time'], now, dwell_time, score, emo_label)
                        
                    elif int(dwell_time) > 1:
                        if 'last_sync' not in session or (now - session['last_sync']).total_seconds() >= 3:
                            session['last_sync'] = now
                            sync_to_db(tracker_id, session['zone'], session['start_time'], now, dwell_time, session.get('sentiment_score'), session.get('sentiment_label'))
                    
                else:
                    # User left their previous zone; Sync to DB!
                    dwell_seconds = (now - session['start_time']).total_seconds()
                    if dwell_seconds > 1: # Ignore micro-jitters
                        sync_to_db(tracker_id, session['zone'], session['start_time'], now, dwell_seconds, session.get('sentiment_score'), session.get('sentiment_label'))
                    
                    # Start new zone 
                    if current_zone:
                        active_visitors[tracker_id] = {'zone': current_zone, 'start_time': now, 'sentiment_checked': False, 'last_sync': now}
                        sync_to_db(tracker_id, current_zone, now, None, 0, None, None)
                    else:
                        del active_visitors[tracker_id]
            else:
                if current_zone:
                    active_visitors[tracker_id] = {'zone': current_zone, 'start_time': now, 'sentiment_checked': False, 'last_sync': now}
                    sync_to_db(tracker_id, current_zone, now, None, 0, None, None)

            labels.append(label_text)

        # 3. Annotate Frame for WebSocket
        annotated_frame = frame.copy()
        annotated_frame = box_annotator.annotate(scene=annotated_frame, detections=detections)
        annotated_frame = label_annotator.annotate(scene=annotated_frame, detections=detections, labels=labels)
        
        for zone_name, annotator in annotators.items():
            annotated_frame = annotator.annotate(scene=annotated_frame)

        # Base64 Encode for Frontend Display
        if ws_manager is not None:
            _, buffer = cv2.imencode('.jpg', annotated_frame)
            frame_b64 = base64.b64encode(buffer).decode('utf-8')
            # Use the bridge to send the frame to the async event loop
            ws_manager.send_frame(frame_b64)

    cap.release()
