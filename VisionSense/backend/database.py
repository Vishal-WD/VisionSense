from sqlalchemy import create_engine, Column, Integer, String, Float, DateTime, MetaData
from sqlalchemy.orm import declarative_base, sessionmaker
from datetime import datetime
import os

# Connecting to the provided PostgreSQL DevFest database
DATABASE_URL = "postgresql://postgres:1234@localhost:5432/DevFest"

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class VisitorSession(Base):
    """
    Records an individual visitor's session after they leave the camera frame.
    """
    __tablename__ = "visitor_sessions"

    id = Column(Integer, primary_key=True, index=True)
    visitor_id = Column(Integer, index=True) # ID from ByteTrack
    zone = Column(String, index=True)        # Polygon zone entered ('Small_Tiles', 'Large_Slabs')
    start_time = Column(DateTime, default=datetime.utcnow)
    end_time = Column(DateTime, nullable=True)
    dwell_time_seconds = Column(Float, default=0.0) 
    sentiment_score = Column(Float, nullable=True) # 0-100 Interest score from DeepFace
    sentiment_label = Column(String, nullable=True) # e.g. 'happy', 'neutral'

# Create tables
def init_db():
    Base.metadata.create_all(bind=engine)

# Dependency to get db session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
