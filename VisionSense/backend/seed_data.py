from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from database import Base, VisitorSession
from datetime import datetime, timedelta
import random

DATABASE_URL = "postgresql://postgres:1234@localhost:5432/DevFest"
engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def seed_data():
    db = SessionLocal()
    # Clear existing data if needed (optional, but good for fresh seeding)
    # db.query(VisitorSession).delete()
    
    zones = ["Small_Tiles", "Large_Slabs", "Entrance", "Checkout_Area", "Central_Aisle"]
    sentiments = ["happy", "neutral", "surprised", "sad"]
    
    now = datetime.utcnow()
    
    print(f"Seeding historical data for the last 24 hours...")
    
    for i in range(1, 501): # 500 sessions
        # Random time in the last 24 hours
        minutes_ago = random.randint(0, 1440)
        start_time = now - timedelta(minutes=minutes_ago)
        dwell = random.randint(5, 300)
        end_time = start_time + timedelta(seconds=dwell)
        
        # Decide if they got sentiment checked (>5s)
        score = random.randint(30, 95) if dwell > 5 else None
        label = random.choice(sentiments) if score else None
        
        session = VisitorSession(
            visitor_id=random.randint(1000, 9999),
            zone=random.choice(zones),
            start_time=start_time,
            end_time=end_time,
            dwell_time_seconds=dwell,
            sentiment_score=score,
            sentiment_label=label
        )
        db.add(session)
    
    db.commit()
    db.close()
    print("Seeding complete! 500 records added.")

if __name__ == "__main__":
    seed_data()
