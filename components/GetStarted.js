'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, CameraOff, CheckCircle, AlertCircle, Loader2, Eye, User, Shield, Sparkles, Download } from 'lucide-react';

export default function GetStarted() {
  const [isWebgazerLoaded, setIsWebgazerLoaded] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [detectionStatus, setDetectionStatus] = useState('idle'); // idle, detecting, detected, error
  const [faceDetected, setFaceDetected] = useState(false);
  const [eyeTrackingData, setEyeTrackingData] = useState(null);
  const [isCalibrating, setIsCalibrating] = useState(false);
  const [calibrationStep, setCalibrationStep] = useState(0);
  const [calibrationComplete, setCalibrationComplete] = useState(false);
  const [capturedImage, setCapturedImage] = useState(null);
  const [statusMessage, setStatusMessage] = useState('Click "Start Camera" to begin');
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const calibrationCanvasRef = useRef(null);
  const webgazerRef = useRef(null);
  
  // Calibration points positions (percentage of screen)
  const calibrationPoints = [
    { x: 10, y: 10, label: 'Top Left' },
    { x: 90, y: 10, label: 'Top Right' },
    { x: 50, y: 50, label: 'Center' },
    { x: 10, y: 90, label: 'Bottom Left' },
    { x: 90, y: 90, label: 'Bottom Right' }
  ];

  useEffect(() => {
    // Dynamically load webgazer
    const loadWebgazer = async () => {
      try {
        if (typeof window !== 'undefined') {
          const webgazer = (await import('webgazer')).default;
          webgazerRef.current = webgazer;
          setIsWebgazerLoaded(true);
        }
      } catch (error) {
        console.error('Error loading webgazer:', error);
        setStatusMessage('Error loading eye tracking library');
        setDetectionStatus('error');
      }
    };

    loadWebgazer();

    return () => {
      if (webgazerRef.current) {
        webgazerRef.current.end();
      }
    };
  }, []);

  const startCamera = async () => {
    if (!webgazerRef.current) {
      setStatusMessage('Eye tracking library not loaded');
      return;
    }

    try {
      setDetectionStatus('detecting');
      setStatusMessage('Initializing camera and face detection...');
      setIsCameraActive(true);

      // Initialize webgazer
      await webgazerRef.current
        .setGazeListener((data, timestamp) => {
          if (data) {
            setEyeTrackingData(data);
            setFaceDetected(true);
            
            // Draw red cursor for iris direction on canvas
            if (canvasRef.current) {
              const canvas = canvasRef.current;
              const ctx = canvas.getContext('2d');
              const rect = canvas.getBoundingClientRect();
              
              // Scale coordinates to canvas size
              const scaleX = canvas.width / rect.width;
              const scaleY = canvas.height / rect.height;
              const scaledX = data.x * scaleX;
              const scaledY = data.y * scaleY;
              
              ctx.clearRect(0, 0, canvas.width, canvas.height);
              
              // Draw red cursor (larger)
              ctx.fillStyle = '#ef4444';
              ctx.beginPath();
              ctx.arc(scaledX, scaledY, 15, 0, 2 * Math.PI);
              ctx.fill();
              
              // Draw red glow effect
              ctx.fillStyle = 'rgba(239, 68, 68, 0.4)';
              ctx.beginPath();
              ctx.arc(scaledX, scaledY, 30, 0, 2 * Math.PI);
              ctx.fill();
              
              // Draw crosshair
              ctx.strokeStyle = '#ef4444';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.moveTo(scaledX - 25, scaledY);
              ctx.lineTo(scaledX + 25, scaledY);
              ctx.moveTo(scaledX, scaledY - 25);
              ctx.lineTo(scaledX, scaledY + 25);
              ctx.stroke();
            }
          }
        })
        .showVideo(true)
        .showFaceOverlay(true)
        .showFaceFeedbackBox(true)
        .begin();

      // Set webgazer video position
      const videoElement = document.getElementById('webgazerVideoFeed');
      if (videoElement) {
        videoElement.style.position = 'absolute';
        videoElement.style.top = '50%';
        videoElement.style.left = '50%';
        videoElement.style.transform = 'translate(-50%, -50%)';
        videoElement.style.width = '100%';
        videoElement.style.maxWidth = '640px';
        videoElement.style.borderRadius = '1rem';
        videoElement.style.border = '2px solid rgba(34, 211, 238, 0.3)';
      }

      setStatusMessage('Camera active - Please look at the screen');
      setDetectionStatus('detected');
      
      // Start face detection check
      const faceCheckInterval = setInterval(() => {
        const prediction = webgazerRef.current.getCurrentPrediction();
        if (prediction) {
          setFaceDetected(true);
          setStatusMessage('Face and eyes detected - Tracking active');
        } else {
          setFaceDetected(false);
          setStatusMessage('Please position your face in the camera');
        }
      }, 1000);

      return () => clearInterval(faceCheckInterval);
    } catch (error) {
      console.error('Error starting camera:', error);
      setDetectionStatus('error');
      setStatusMessage('Failed to access camera. Please check permissions.');
      setIsCameraActive(false);
    }
  };

  const stopCamera = async () => {
    // First, stop all media stream tracks to turn off the camera light
    try {
      const videoElement = document.getElementById('webgazerVideoFeed');
      if (videoElement && videoElement.srcObject) {
        const stream = videoElement.srcObject;
        const tracks = stream.getTracks();
        
        tracks.forEach(track => {
          track.stop();
          console.log('Stopped media track:', track.kind, track.label);
        });
        
        videoElement.srcObject = null;
      }
    } catch (error) {
      console.error('Error stopping media tracks:', error);
    }
    
    // Then end webgazer session
    if (webgazerRef.current) {
      try {
        await webgazerRef.current.end();
        console.log('Webgazer ended successfully');
      } catch (error) {
        console.error('Error ending webgazer:', error);
      }
    }
    
    // Remove webgazer video elements from DOM
    setTimeout(() => {
      try {
        const videoElement = document.getElementById('webgazerVideoFeed');
        const faceOverlay = document.getElementById('webgazerFaceOverlay');
        const faceFeedbackBox = document.getElementById('webgazerFaceFeedbackBox');
        
        if (videoElement && videoElement.parentNode) videoElement.remove();
        if (faceOverlay && faceOverlay.parentNode) faceOverlay.remove();
        if (faceFeedbackBox && faceFeedbackBox.parentNode) faceFeedbackBox.remove();
      } catch (error) {
        console.log('Elements already removed:', error);
      }
    }, 100);
    
    // Clear all canvases
    if (canvasRef.current) {
      const ctx = canvasRef.current.getContext('2d');
      ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    }
    if (calibrationCanvasRef.current) {
      const ctx = calibrationCanvasRef.current.getContext('2d');
      ctx.clearRect(0, 0, calibrationCanvasRef.current.width, calibrationCanvasRef.current.height);
    }
    
    // Reset all states
    setIsCameraActive(false);
    setFaceDetected(false);
    setEyeTrackingData(null);
    setDetectionStatus('idle');
    setStatusMessage('Camera stopped - Webcam is now off');
    setIsCalibrating(false);
    setCalibrationStep(0);
    setCalibrationComplete(false);
  };

  const startCalibration = () => {
    setIsCalibrating(true);
    setCalibrationStep(0);
    setCalibrationComplete(false);
    setStatusMessage('Look at the blue point and click it');
  };

  const isIrisInCalibrationCircle = (point) => {
    if (!eyeTrackingData || !calibrationCanvasRef.current) return false;
    
    const rect = calibrationCanvasRef.current.getBoundingClientRect();
    
    // eyeTrackingData.x and eyeTrackingData.y are in screen pixel coordinates
    const irisScreenX = eyeTrackingData.x;
    const irisScreenY = eyeTrackingData.y;
    
    // Convert calibration point percentage to screen pixel coordinates
    const targetScreenX = rect.left + (point.x / 100) * rect.width;
    const targetScreenY = rect.top + (point.y / 100) * rect.height;
    
    // Calculate distance between red iris dot and calibration point center (in screen pixels)
    const distance = Math.sqrt(
      Math.pow(irisScreenX - targetScreenX, 2) + 
      Math.pow(irisScreenY - targetScreenY, 2)
    );
    
    // Tolerance radius in screen pixels (about 100px for comfortable target)
    const toleranceRadius = 100;
    
    console.log('Calibration check:', {
      iris: { x: Math.round(irisScreenX), y: Math.round(irisScreenY) },
      target: { x: Math.round(targetScreenX), y: Math.round(targetScreenY) },
      distance: Math.round(distance),
      threshold: toleranceRadius,
      withinRange: distance <= toleranceRadius
    });
    
    return distance <= toleranceRadius;
  };

  const handleCalibrationClick = async (point, index) => {
    if (!webgazerRef.current || !eyeTrackingData) return;
    
    // Check if the red iris dot is within the calibration circle
    if (!isIrisInCalibrationCircle(point)) {
      setStatusMessage(`Move your red iris dot to the ${point.label} point!`);
      return; // Don't proceed if iris is not within the calibration circle
    }
    
    // Record calibration point click
    const canvas = calibrationCanvasRef.current;
    if (canvas) {
      const rect = canvas.getBoundingClientRect();
      const x = (point.x / 100) * rect.width;
      const y = (point.y / 100) * rect.height;
      
      // Webgazer will automatically record this click for calibration
      webgazerRef.current.recordScreenPosition(x, y, 'click');
      
      // Visual feedback - successful calibration
      setStatusMessage(`${point.label} calibrated! ✓`);
      
      // Wait a moment before moving to next point
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    // Move to next calibration point
    if (index < calibrationPoints.length - 1) {
      setCalibrationStep(index + 1);
      setStatusMessage(`Calibration ${index + 2}/${calibrationPoints.length} - Look at the cyan point`);
    } else {
      // Calibration complete
      setCalibrationStep(calibrationPoints.length);
      setIsCalibrating(false);
      setCalibrationComplete(true);
      setStatusMessage('Calibration complete! Capturing iris image...');
      
      // Capture photo after calibration
      await captureIrisPhoto();
    }
  };

  const captureIrisPhoto = async () => {
    try {
      const videoElement = document.getElementById('webgazerVideoFeed');
      const faceOverlay = document.getElementById('webgazerFaceOverlay');
      const faceFeedbackBox = document.getElementById('webgazerFaceFeedbackBox');
      
      if (videoElement && webgazerRef.current) {
        // Create TWO canvases: one for clean save, one for display
        
        // 1. Clean canvas for database (NO overlays, just the face)
        const cleanCanvas = document.createElement('canvas');
        cleanCanvas.width = videoElement.videoWidth;
        cleanCanvas.height = videoElement.videoHeight;
        const cleanCtx = cleanCanvas.getContext('2d');
        
        // Draw ONLY the video frame (clean face image)
        cleanCtx.drawImage(videoElement, 0, 0, cleanCanvas.width, cleanCanvas.height);
        
        // Convert clean image to base64 for database
        const cleanImageData = cleanCanvas.toDataURL('image/png');
        
        // 2. Display canvas with overlays (for preview thumbnail)
        const displayCanvas = document.createElement('canvas');
        displayCanvas.width = videoElement.videoWidth;
        displayCanvas.height = videoElement.videoHeight;
        const displayCtx = displayCanvas.getContext('2d');
        
        // Draw the video frame
        displayCtx.drawImage(videoElement, 0, 0, displayCanvas.width, displayCanvas.height);
        
        // Get current eye prediction data
        const prediction = webgazerRef.current.getCurrentPrediction();
        if (prediction && eyeTrackingData) {
          // Calculate scale factors
          const scaleX = displayCanvas.width / canvasRef.current.getBoundingClientRect().width;
          const scaleY = displayCanvas.height / canvasRef.current.getBoundingClientRect().height;
          
          const irisX = eyeTrackingData.x * scaleX;
          const irisY = eyeTrackingData.y * scaleY;
          
          // Draw face bounding box if feedback box is available
          if (faceFeedbackBox) {
            const rect = faceFeedbackBox.getBoundingClientRect();
            const videoRect = videoElement.getBoundingClientRect();
            
            if (rect.width > 0 && rect.height > 0) {
              const boxX = (rect.left - videoRect.left) * scaleX;
              const boxY = (rect.top - videoRect.top) * scaleY;
              const boxW = rect.width * scaleX;
              const boxH = rect.height * scaleY;
              
              // Draw face detection box
              displayCtx.strokeStyle = '#22d3ee';
              displayCtx.lineWidth = 3;
              displayCtx.strokeRect(boxX, boxY, boxW, boxH);
            }
          }
          
          // Draw iris detection circle (outer)
          displayCtx.strokeStyle = '#ef4444';
          displayCtx.lineWidth = 4;
          displayCtx.beginPath();
          displayCtx.arc(irisX, irisY, 30, 0, 2 * Math.PI);
          displayCtx.stroke();
          
          // Draw inner iris circle
          displayCtx.strokeStyle = '#fbbf24';
          displayCtx.lineWidth = 2;
          displayCtx.beginPath();
          displayCtx.arc(irisX, irisY, 15, 0, 2 * Math.PI);
          displayCtx.stroke();
          
          // Draw crosshair
          displayCtx.strokeStyle = '#22d3ee';
          displayCtx.lineWidth = 2;
          displayCtx.beginPath();
          displayCtx.moveTo(irisX - 40, irisY);
          displayCtx.lineTo(irisX + 40, irisY);
          displayCtx.moveTo(irisX, irisY - 40);
          displayCtx.lineTo(irisX, irisY + 40);
          displayCtx.stroke();
          
          // Add labels
          displayCtx.fillStyle = '#ef4444';
          displayCtx.font = 'bold 20px Arial';
          displayCtx.fillText('IRIS DETECTED', irisX - 60, irisY - 50);
          
          displayCtx.fillStyle = '#22d3ee';
          displayCtx.font = 'bold 16px Arial';
          displayCtx.fillText('FACE VERIFIED', 20, 30);
        }
        
        // Convert display image to base64 for preview
        const displayImageData = displayCanvas.toDataURL('image/png');
        setCapturedImage(displayImageData); // Show annotated version to user
        
        // Save CLEAN image to database via API
        try {
          setStatusMessage('Saving biometric data to database...');
          
          const response = await fetch('/api/user/photo', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              photoData: cleanImageData, // Send clean image without overlays
              irisImages: [{
                imageData: cleanImageData, // Store clean image
                calibrationPoint: 'completion',
                timestamp: new Date().toISOString(),
              }],
            }),
          });
          
          if (response.ok) {
            const result = await response.json();
            setStatusMessage('✓ Biometric registration complete! Photo saved to database.');
            console.log('Photo saved successfully:', result);
          } else {
            const error = await response.json();
            setStatusMessage(`Failed to save photo: ${error.error}`);
            console.error('Save failed:', error);
          }
        } catch (apiError) {
          console.error('API save error:', apiError);
          setStatusMessage('Error saving photo to database');
          
          // Fallback: Save to localStorage (clean image)
          localStorage.setItem('irisImage', cleanImageData);
          localStorage.setItem('irisImageTimestamp', new Date().toISOString());
        }
      }
    } catch (error) {
      console.error('Error capturing photo:', error);
      setStatusMessage('Error capturing iris image');
    }
  };

  const downloadImage = () => {
    if (capturedImage) {
      const link = document.createElement('a');
      link.download = `iris-capture-${Date.now()}.png`;
      link.href = capturedImage;
      link.click();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-black to-gray-900 pt-24 pb-12 px-4 sm:px-6 lg:px-8">
      {/* Animated Background */}
      <div className="fixed inset-0 opacity-20 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-cyan-500 rounded-full mix-blend-multiply filter blur-3xl animate-blob"></div>
        <div className="absolute top-1/3 right-1/4 w-96 h-96 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-2000"></div>
        <div className="absolute bottom-1/4 left-1/2 w-96 h-96 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl animate-blob animation-delay-4000"></div>
      </div>

      <div className="relative max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center space-x-2 bg-white/5 backdrop-blur-sm border border-white/10 rounded-full px-4 py-2 mb-6">
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <span className="text-sm text-gray-300">AI-Powered Biometric Registration</span>
          </div>
          <h1 className="text-4xl md:text-6xl font-bold text-white mb-4">
            Get Started with <span className="bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">SmartAttend</span>
          </h1>
          <p className="text-xl text-gray-400 max-w-2xl mx-auto">
            Register your biometric data using advanced face and iris detection technology
          </p>
        </motion.div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Camera Feed Section */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="lg:col-span-2"
          >
            <div className="relative bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 rounded-full blur-3xl"></div>
              
              <h2 className="text-2xl font-bold text-white mb-4 flex items-center space-x-2">
                <Camera className="w-6 h-6 text-cyan-400" />
                <span>Live Camera Feed</span>
              </h2>

              {/* Camera View Container - Larger Size */}
              <div className="relative bg-black/50 rounded-xl overflow-hidden w-full" style={{ aspectRatio: '16/9', minHeight: '500px', maxHeight: '600px' }}>
                {/* Canvas for gaze visualization overlay */}
                <canvas
                  ref={canvasRef}
                  width={1920}
                  height={1080}
                  className="absolute top-0 left-0 w-full h-full pointer-events-none z-10"
                  style={{ mixBlendMode: 'screen' }}
                />
                
                {/* Calibration overlay */}
                <AnimatePresence>
                  {isCalibrating && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      ref={calibrationCanvasRef}
                      className="absolute top-0 left-0 w-full h-full bg-black/70 backdrop-blur-sm rounded-xl z-20 overflow-hidden"
                    >
                      {calibrationPoints.map((point, index) => (
                        <motion.button
                          key={index}
                          initial={{ scale: 0, opacity: 0 }}
                          animate={{
                            scale: calibrationStep === index ? [1, 1.2, 1] : 0.3,
                            opacity: calibrationStep === index ? 1 : 0.3
                          }}
                          transition={{
                            duration: 0.6,
                            repeat: calibrationStep === index ? Infinity : 0,
                            repeatDelay: 0.2
                          }}
                          onClick={() => handleCalibrationClick(point, index)}
                          disabled={calibrationStep !== index}
                          className={`absolute transform -translate-x-1/2 -translate-y-1/2 ${
                            calibrationStep === index ? 'cursor-pointer z-30' : 'cursor-default'
                          }`}
                          style={{
                            left: `${point.x}%`,
                            top: `${point.y}%`
                          }}
                        >
                          <div className="relative">
                            {/* Main calibration point */}
                            <div className={`w-16 h-16 rounded-full ${
                              calibrationStep === index 
                                ? (isIrisInCalibrationCircle(point) 
                                    ? 'bg-green-500 shadow-lg shadow-green-500/50' 
                                    : 'bg-cyan-500 shadow-lg shadow-cyan-500/50')
                                : 'bg-gray-500'
                            } flex items-center justify-center transition-colors duration-300`}>
                              <div className="w-4 h-4 rounded-full bg-white"></div>
                            </div>
                            
                            {/* Inner target zone for red iris dot */}
                            {calibrationStep === index && (
                              <div className={`absolute inset-0 w-20 h-20 rounded-full border-2 ${
                                isIrisInCalibrationCircle(point) 
                                  ? 'border-green-400 border-solid' 
                                  : 'border-yellow-400 border-dashed'
                              } transform -translate-x-2 -translate-y-2 pointer-events-none transition-all duration-300`}>
                              </div>
                            )}
                            
                            {/* Pulsing ring for active point */}
                            {calibrationStep === index && (
                              <motion.div
                                animate={{ scale: [1, 1.5, 1], opacity: [1, 0, 1] }}
                                transition={{ duration: 1.5, repeat: Infinity }}
                                className={`absolute inset-0 rounded-full border-4 ${
                                  isIrisInCalibrationCircle(point) 
                                    ? 'border-green-400' 
                                    : 'border-cyan-400'
                                }`}
                              />
                            )}
                            
                            {/* Label */}
                            {calibrationStep === index && (
                              <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="absolute top-20 left-1/2 transform -translate-x-1/2 bg-cyan-500/20 backdrop-blur-sm border border-cyan-500/30 rounded-lg px-4 py-2 whitespace-nowrap"
                              >
                                <p className="text-cyan-300 text-sm font-medium">{point.label}</p>
                                <p className="text-cyan-400 text-xs">Click here</p>
                              </motion.div>
                            )}
                          </div>
                        </motion.button>
                      ))}
                      
                      {/* Progress indicator */}
                      <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-black/70 backdrop-blur-sm border border-cyan-500/30 rounded-lg px-6 py-3">
                        <p className="text-cyan-300 text-sm font-medium text-center">
                          Calibration: {calibrationStep + 1} / {calibrationPoints.length}
                        </p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
                
                {!isCameraActive && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-center">
                      <Camera className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                      <p className="text-gray-500 text-lg">Canvas for Calibration</p>
                      <p className="text-gray-600 text-sm mt-2">Start camera to begin iris detection</p>
                    </div>
                  </div>
                )}

                {/* Status Overlay */}
                {isCameraActive && (
                  <div className="absolute top-4 left-4 right-4 z-20">
                    <div className={`flex items-center space-x-2 px-4 py-2 rounded-lg backdrop-blur-sm ${
                      faceDetected 
                        ? 'bg-green-500/20 border border-green-500/30' 
                        : 'bg-yellow-500/20 border border-yellow-500/30'
                    }`}>
                      {faceDetected ? (
                        <>
                          <CheckCircle className="w-5 h-5 text-green-400" />
                          <span className="text-green-300 text-sm font-medium">Face & Eyes Detected</span>
                        </>
                      ) : (
                        <>
                          <Loader2 className="w-5 h-5 text-yellow-400 animate-spin" />
                          <span className="text-yellow-300 text-sm font-medium">Detecting...</span>
                        </>
                      )}
                    </div>
                  </div>
                )}

                {/* Eye tracking info overlay */}
                {eyeTrackingData && !isCalibrating && (
                  <div className="absolute bottom-4 left-4 right-4 z-20">
                    <div className="bg-black/50 backdrop-blur-sm border border-red-500/30 rounded-lg px-4 py-2">
                      <div className="flex items-center justify-between text-xs text-red-300">
                        <span>Iris Position: X: {Math.round(eyeTrackingData.x)}, Y: {Math.round(eyeTrackingData.y)}</span>
                        <span className="flex items-center space-x-1">
                          <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div>
                          <span>Tracking</span>
                        </span>
                      </div>
                    </div>
                  </div>
                )}
                
                {/* Captured image preview */}
                {capturedImage && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="absolute top-4 right-4 z-20"
                  >
                    <div className="bg-green-500/20 backdrop-blur-sm border border-green-500/30 rounded-lg p-2">
                      <img 
                        src={capturedImage} 
                        alt="Captured iris" 
                        className="w-24 h-16 object-cover rounded"
                      />
                      <p className="text-green-300 text-xs text-center mt-1">Saved!</p>
                    </div>
                  </motion.div>
                )}
              </div>

              {/* Controls */}
              <div className="mt-6 flex flex-col sm:flex-row gap-4">
                {!isCameraActive ? (
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={startCamera}
                    disabled={!isWebgazerLoaded}
                    className="flex-1 flex items-center justify-center space-x-2 px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-lg text-white font-semibold shadow-lg shadow-cyan-500/30 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {!isWebgazerLoaded ? (
                      <>
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span>Loading...</span>
                      </>
                    ) : (
                      <>
                        <Camera className="w-5 h-5" />
                        <span>Start Camera</span>
                      </>
                    )}
                  </motion.button>
                ) : (
                  <>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={stopCamera}
                      className="flex-1 flex items-center justify-center space-x-2 px-6 py-3 bg-red-500/20 border border-red-500/30 rounded-lg text-red-300 font-semibold hover:bg-red-500/30 transition-all"
                    >
                      <CameraOff className="w-5 h-5" />
                      <span>Stop Camera</span>
                    </motion.button>
                    
                    {faceDetected && !isCalibrating && !calibrationComplete && (
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={startCalibration}
                        className="flex-1 flex items-center justify-center space-x-2 px-6 py-3 bg-cyan-500/20 border border-cyan-500/30 rounded-lg text-cyan-300 font-semibold hover:bg-cyan-500/30 transition-all"
                      >
                        <Eye className="w-5 h-5" />
                        <span>Start Calibration</span>
                      </motion.button>
                    )}
                    
                    {calibrationComplete && capturedImage && (
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={downloadImage}
                        className="flex-1 flex items-center justify-center space-x-2 px-6 py-3 bg-green-500/20 border border-green-500/30 rounded-lg text-green-300 font-semibold hover:bg-green-500/30 transition-all"
                      >
                        <Download className="w-5 h-5" />
                        <span>Download Image</span>
                      </motion.button>
                    )}
                  </>
                )}
              </div>
            </div>
          </motion.div>

          {/* Info Sidebar */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="space-y-6"
          >
            {/* Status Card */}
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Detection Status</h3>
              <div className="space-y-4">
                <div className="flex items-start space-x-3">
                  {detectionStatus === 'detected' ? (
                    <CheckCircle className="w-5 h-5 text-green-400 mt-0.5" />
                  ) : detectionStatus === 'detecting' ? (
                    <Loader2 className="w-5 h-5 text-cyan-400 animate-spin mt-0.5" />
                  ) : detectionStatus === 'error' ? (
                    <AlertCircle className="w-5 h-5 text-red-400 mt-0.5" />
                  ) : (
                    <Camera className="w-5 h-5 text-gray-400 mt-0.5" />
                  )}
                  <div>
                    <p className="text-sm text-gray-300">{statusMessage}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Features Card */}
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4">What We Detect</h3>
              <div className="space-y-3">
                <div className="flex items-center space-x-3 p-3 bg-cyan-500/10 rounded-lg">
                  <User className="w-5 h-5 text-cyan-400" />
                  <span className="text-sm text-gray-300">Face Recognition</span>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-blue-500/10 rounded-lg">
                  <Eye className="w-5 h-5 text-blue-400" />
                  <span className="text-sm text-gray-300">Iris & Gaze Tracking</span>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-purple-500/10 rounded-lg">
                  <Shield className="w-5 h-5 text-purple-400" />
                  <span className="text-sm text-gray-300">Liveness Detection</span>
                </div>
              </div>
            </div>

            {/* Instructions Card */}
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6">
              <h3 className="text-lg font-semibold text-white mb-4">Instructions</h3>
              <ol className="space-y-2 text-sm text-gray-300">
                <li className="flex items-start space-x-2">
                  <span className="text-cyan-400 font-semibold">1.</span>
                  <span>Click "Start Camera" to begin</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-cyan-400 font-semibold">2.</span>
                  <span>Position your face in the camera frame</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-cyan-400 font-semibold">3.</span>
                  <span>Click "Start Calibration" when ready</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-cyan-400 font-semibold">4.</span>
                  <span>Click each blue calibration point (5 points)</span>
                </li>
                <li className="flex items-start space-x-2">
                  <span className="text-cyan-400 font-semibold">5.</span>
                  <span>Iris image will be captured automatically</span>
                </li>
              </ol>
            </div>
            
            {/* Calibration Progress Card */}
            {(isCalibrating || calibrationComplete) && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-cyan-500/10 backdrop-blur-sm border border-cyan-500/30 rounded-2xl p-6"
              >
                <h3 className="text-lg font-semibold text-cyan-300 mb-4 flex items-center space-x-2">
                  <CheckCircle className="w-5 h-5" />
                  <span>Calibration Progress</span>
                </h3>
                <div className="space-y-3">
                  {calibrationPoints.map((point, index) => (
                    <div key={index} className="flex items-center space-x-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        index < calibrationStep 
                          ? 'bg-green-500' 
                          : index === calibrationStep 
                          ? 'bg-cyan-500 animate-pulse' 
                          : 'bg-gray-600'
                      }`}>
                        {index < calibrationStep ? (
                          <CheckCircle className="w-5 h-5 text-white" />
                        ) : (
                          <span className="text-white text-sm">{index + 1}</span>
                        )}
                      </div>
                      <span className={`text-sm ${
                        index <= calibrationStep ? 'text-cyan-300' : 'text-gray-500'
                      }`}>
                        {point.label}
                      </span>
                    </div>
                  ))}
                </div>
                {calibrationComplete && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="mt-4 p-3 bg-green-500/20 border border-green-500/30 rounded-lg"
                  >
                    <p className="text-green-300 text-sm text-center font-medium">
                      ✓ Calibration Complete!
                    </p>
                  </motion.div>
                )}
              </motion.div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
