from database import init_db
from cv_engine import process_video_feed

# 1. Initialize Tables
print("Initializing PostgreSQL tables under 'DevFest' database...")
init_db()

# 2. Run the Video Engine
print("Running VisionSense Tracking Pipeline (CTRL+C to quit)...")
try:
    process_video_feed(source_path="../data/sample_video.mp4")
except KeyboardInterrupt:
    print("Test finished.")
