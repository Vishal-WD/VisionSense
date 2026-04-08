# 👁️ VisionSense: AI-Driven Retail Analytics System

**Winner of 1st Place at DEV-FEST 2.0 (KARE SCRS Hackathon) | Built for Orientbell Tiles**

VisionSense is a sophisticated computer vision solution designed to transform retail showrooms into data-driven environments. By analyzing customer behavior, dwell times, and sentiments, it provides retailers with actionable insights to optimize store layouts and improve the customer experience.

---

## 🚀 Key Features

* **Multi-Stage CV Pipeline:** A robust architecture for real-time video stream processing.
* **Customer vs. Staff Classification:** Uses Color Histogram Matching to filter out staff movement, ensuring 95%+ accuracy in customer-only analytics.
* **Navigation & Dwell Time Tracking:** Monitors customer paths and identifies "hot zones" where customers spend the most time.
* **Real-Time Sentiment Analysis:** Detects pre-purchase customer feedback by analyzing facial expressions at the point of interaction.
* **Heatmap Generation:** Visualizes showroom traffic to help optimize product placement and showroom flow.

---

## 🛠️ Tech Stack

### Core AI & Computer Vision
* **Object Detection:** YOLOv11 (State-of-the-art real-time detection)
* **Object Tracking:** ByteTrack (Multi-object tracking with high ID retention)
* **Sentiment Analysis:** DeepFace (Facial attribute analysis)
* **Classification:** Color Histogram Matching (Staff vs. Customer segregation)

### Software & Tools
* **Language:** Python 3.10+
* **Libraries:** OpenCV, PyTorch, NumPy, Pandas
* **Visualization:** Matplotlib / Seaborn (for analytics reports)

---

## 📊 System Architecture

1.  **Ingestion:** Real-time RTSP/CCTV camera feed ingestion.
2.  **Detection & Tracking:** YOLOv11 identifies persons, and ByteTrack assigns unique IDs to track movement paths.
3.  **Filtering:** The Staff Classifier removes employees from the dataset based on uniform color profiles.
4.  **Analysis:** DeepFace captures facial sentiment when a customer dwells near a specific product zone for >5 seconds.
5.  **Insights:** Data is aggregated into a dashboard showing peak hours, popular zones, and average sentiment scores.

---

## 💻 Code Snippets

### 1. Detection & Tracking (YOLOv11 + ByteTrack)
```python
from ultralytics import YOLO

# Initialize YOLOv11 Model
model = YOLO("yolo11n.pt")

# Perform tracking on camera stream
results = model.track(source="showroom_feed.mp4", tracker="bytetrack.yaml", persist=True)

for result in results:
    boxes = result.boxes.xyxy.cpu().numpy()
    track_ids = result.boxes.id.int().cpu().tolist()
    # Process movement logic...
2. Staff Filtering (Color Histogram)
Python
import cv2

def is_staff(image, staff_color_profile):
    hsv_img = cv2.cvtColor(image, cv2.COLOR_BGR2HSV)
    hist = cv2.calcHist([hsv_img], [0, 1], None, [180, 256], [0, 180, 0, 256])
    cv2.normalize(hist, hist, 0, 1, cv2.NORM_MINMAX)
    
    # Compare with pre-saved staff uniform profile
    similarity = cv2.compareHist(staff_color_profile, hist, cv2.HISTCMP_CORREL)
    return similarity > 0.85 # Threshold for staff identification
📦 Installation & Setup
Clone the Repository

Bash
git clone [https://github.com/your-username/visionsense.git](https://github.com/your-username/visionsense.git)
cd visionsense
Install Dependencies

Bash
pip install -r requirements.txt
Run Inference

Bash
python main.py --source 0 # Use 0 for webcam or path to video file
🏆 Achievements
1st Place Winner: DEV-FEST 2.0 Hackathon (KARE SCRS).

Industry Ready: Engineered specifically for the retail challenges faced by Orientbell Tiles.

📄 License
Distributed under the MIT License. See LICENSE for more information.

Developed by Vishal
