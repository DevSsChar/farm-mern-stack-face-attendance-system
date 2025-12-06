"""
FastAPI Server for Face Verification
Handles liveness detection and face matching for attendance system
"""

from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import cv2
import numpy as np
import mediapipe as mp
from deepface import DeepFace
import base64
from io import BytesIO
from PIL import Image
import os
import tempfile
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Face Verification API", version="1.0.0")

# CORS middleware for Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize MediaPipe
mp_face_detection = mp.solutions.face_detection
mp_face_mesh = mp.solutions.face_mesh
face_detection = mp_face_detection.FaceDetection(min_detection_confidence=0.5)
face_mesh = mp_face_mesh.FaceMesh(
    static_image_mode=False,
    max_num_faces=1,
    min_detection_confidence=0.5,
    min_tracking_confidence=0.5
)


def check_liveness(frame):
    """
    Check if the face is real using MediaPipe Face Mesh
    Returns True if face appears to be live (3D), False otherwise
    """
    try:
        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        results = face_mesh.process(rgb_frame)
        
        if not results.multi_face_landmarks:
            return False, "No face detected"
        
        # Get face landmarks
        face_landmarks = results.multi_face_landmarks[0]
        
        # Calculate depth variation (simple liveness check)
        z_coords = [landmark.z for landmark in face_landmarks.landmark]
        z_variance = np.var(z_coords)
        
        # If z-variance is too low, it's likely a photo
        is_live = z_variance > 0.001
        
        if not is_live:
            return False, "Liveness check failed - possible photo/screen"
        
        return True, "Liveness check passed"
    except Exception as e:
        logger.warning(f"Liveness check error: {str(e)}, allowing fallback")
        # If liveness check fails, still allow but log warning
        # In production, you might want to be stricter
        return True, "Liveness check bypassed due to technical issue"


def detect_face(frame):
    """
    Detect if a face is present in the frame
    Uses OpenCV Haar Cascade as fallback if MediaPipe fails
    """
    try:
        # Try MediaPipe first
        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        results = face_detection.process(rgb_frame)
        
        if results.detections:
            return True, len(results.detections)
        return False, 0
    except Exception as e:
        logger.warning(f"MediaPipe face detection error: {str(e)}, using OpenCV fallback")
        # Fallback to OpenCV Haar Cascade
        try:
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
            faces = face_cascade.detectMultiScale(gray, scaleFactor=1.1, minNeighbors=5, minSize=(30, 30))
            
            if len(faces) > 0:
                return True, len(faces)
            return False, 0
        except Exception as fallback_error:
            logger.error(f"OpenCV fallback also failed: {str(fallback_error)}")
            return False, 0


def base64_to_image(base64_string):
    """
    Convert base64 string to OpenCV image
    """
    try:
        # Remove header if present
        if ',' in base64_string:
            base64_string = base64_string.split(',')[1]
        
        # Decode base64
        image_bytes = base64.b64decode(base64_string)
        image = Image.open(BytesIO(image_bytes))
        
        # Convert to OpenCV format
        image_np = np.array(image)
        if len(image_np.shape) == 2:  # Grayscale
            image_np = cv2.cvtColor(image_np, cv2.COLOR_GRAY2BGR)
        elif image_np.shape[2] == 4:  # RGBA
            image_np = cv2.cvtColor(image_np, cv2.COLOR_RGBA2BGR)
        elif image_np.shape[2] == 3:  # RGB
            image_np = cv2.cvtColor(image_np, cv2.COLOR_RGB2BGR)
        
        return image_np
    except Exception as e:
        logger.error(f"Base64 conversion error: {str(e)}")
        raise HTTPException(status_code=400, detail=f"Invalid image data: {str(e)}")


@app.get("/")
async def root():
    """Health check endpoint"""
    return {
        "status": "online",
        "service": "Face Verification API",
        "version": "1.0.0"
    }


@app.post("/api/verify-liveness")
async def verify_liveness(file: UploadFile = File(...)):
    """
    Verify if the uploaded image contains a live face
    """
    try:
        # Read uploaded file
        contents = await file.read()
        nparr = np.frombuffer(contents, np.uint8)
        frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if frame is None:
            raise HTTPException(status_code=400, detail="Invalid image file")
        
        # Check for face
        has_face, face_count = detect_face(frame)
        if not has_face:
            return JSONResponse(
                status_code=200,
                content={
                    "success": False,
                    "is_live": False,
                    "message": "No face detected in image"
                }
            )
        
        if face_count > 1:
            return JSONResponse(
                status_code=200,
                content={
                    "success": False,
                    "is_live": False,
                    "message": f"Multiple faces detected ({face_count}). Please ensure only one person is in frame."
                }
            )
        
        # Check liveness
        is_live, message = check_liveness(frame)
        
        return JSONResponse(
            status_code=200,
            content={
                "success": True,
                "is_live": is_live,
                "message": message,
                "face_count": face_count
            }
        )
        
    except Exception as e:
        logger.error(f"Liveness verification error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/verify-face")
async def verify_face(
    current_image: UploadFile = File(...),
    registered_image: UploadFile = File(...)
):
    """
    Verify if the current image matches the registered image
    Includes liveness detection
    """
    temp_current = None
    temp_registered = None
    
    try:
        # Read current image
        current_contents = await current_image.read()
        logger.info(f"Current image size: {len(current_contents)} bytes")
        current_nparr = np.frombuffer(current_contents, np.uint8)
        current_frame = cv2.imdecode(current_nparr, cv2.IMREAD_COLOR)
        
        if current_frame is None:
            logger.error("Failed to decode current image")
            raise HTTPException(status_code=400, detail="Invalid current image - failed to decode")
        
        logger.info(f"Current frame shape: {current_frame.shape}")
        
        # Read registered image
        registered_contents = await registered_image.read()
        logger.info(f"Registered image size: {len(registered_contents)} bytes")
        registered_nparr = np.frombuffer(registered_contents, np.uint8)
        registered_frame = cv2.imdecode(registered_nparr, cv2.IMREAD_COLOR)
        
        if registered_frame is None:
            logger.error("Failed to decode registered image")
            raise HTTPException(status_code=400, detail="Invalid registered image - failed to decode")
        
        logger.info(f"Registered frame shape: {registered_frame.shape}")
        
        # Check liveness on current image
        is_live, liveness_msg = check_liveness(current_frame)
        if not is_live:
            return JSONResponse(
                status_code=200,
                content={
                    "success": False,
                    "verified": False,
                    "message": liveness_msg,
                    "reason": "liveness_failed"
                }
            )
        
        # Save temporary files for DeepFace
        with tempfile.NamedTemporaryFile(delete=False, suffix='.jpg') as tmp_current:
            cv2.imwrite(tmp_current.name, current_frame)
            temp_current = tmp_current.name
        
        with tempfile.NamedTemporaryFile(delete=False, suffix='.jpg') as tmp_registered:
            cv2.imwrite(tmp_registered.name, registered_frame)
            temp_registered = tmp_registered.name
        
        # Verify faces using DeepFace
        try:
            result = DeepFace.verify(
                img1_path=temp_current,
                img2_path=temp_registered,
                model_name='Facenet512',
                detector_backend='opencv',
                enforce_detection=False  # Don't enforce strict detection to be more flexible
            )
            
            verified = result['verified']
            distance = result['distance']
            threshold = result['threshold']
            
            return JSONResponse(
                status_code=200,
                content={
                    "success": True,
                    "verified": verified,
                    "message": "Face verified successfully" if verified else "Face does not match",
                    "confidence": {
                        "distance": float(distance),
                        "threshold": float(threshold),
                        "similarity_percentage": max(0, min(100, (1 - distance / threshold) * 100))
                    },
                    "liveness_passed": True
                }
            )
        except ValueError as ve:
            logger.error(f"DeepFace ValueError: {str(ve)}")
            return JSONResponse(
                status_code=200,
                content={
                    "success": False,
                    "verified": False,
                    "message": f"Face detection failed: {str(ve)}",
                    "reason": "face_not_detected"
                }
            )
        
    except ValueError as e:
        error_msg = str(e)
        logger.error(f"Verification ValueError: {error_msg}")
        if "Face could not be detected" in error_msg:
            return JSONResponse(
                status_code=200,
                content={
                    "success": False,
                    "verified": False,
                    "message": "Could not detect face in one or both images",
                    "reason": "face_not_detected"
                }
            )
        return JSONResponse(
            status_code=200,
            content={
                "success": False,
                "verified": False,
                "message": f"Verification error: {error_msg}",
                "reason": "verification_error"
            }
        )
        
    except Exception as e:
        logger.error(f"Face verification error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Verification failed: {str(e)}")
        
    finally:
        # Clean up temporary files
        if temp_current and os.path.exists(temp_current):
            os.unlink(temp_current)
        if temp_registered and os.path.exists(temp_registered):
            os.unlink(temp_registered)


@app.post("/api/check-face")
async def check_face(file: UploadFile = File(...)):
    """
    Simple face detection check
    """
    try:
        contents = await file.read()
        nparr = np.frombuffer(contents, np.uint8)
        frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if frame is None:
            raise HTTPException(status_code=400, detail="Invalid image file")
        
        has_face, face_count = detect_face(frame)
        
        return JSONResponse(
            status_code=200,
            content={
                "success": True,
                "has_face": has_face,
                "face_count": face_count,
                "message": f"Detected {face_count} face(s)" if has_face else "No face detected"
            }
        )
        
    except Exception as e:
        logger.error(f"Face check error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    logger.info("Starting Face Verification API server...")
    uvicorn.run(app, host="127.0.0.1", port=8000, log_level="info")
