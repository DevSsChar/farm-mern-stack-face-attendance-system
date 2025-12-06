'use client';

import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, CameraOff, CheckCircle, AlertCircle, Loader2, Clock, User as UserIcon, Calendar, Video } from 'lucide-react';
import { useSession } from 'next-auth/react';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

export default function LogAttendance() {
  const { data: session } = useSession();
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState('idle'); // idle, verifying, success, failed
  const [statusMessage, setStatusMessage] = useState('Click "Start Camera" to log attendance');
  const [attendanceLog, setAttendanceLog] = useState([]);
  const [todayLogged, setTodayLogged] = useState(false);
  
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    // Check if already logged today
    checkTodayAttendance();
    
    return () => {
      stopCamera();
    };
  }, []);

  const checkTodayAttendance = async () => {
    try {
      const response = await fetch('/api/attendance/check-today');
      const data = await response.json();
      if (data.logged) {
        setTodayLogged(true);
        setStatusMessage(`Attendance already logged today at ${data.time}`);
      }
    } catch (error) {
      console.error('Error checking attendance:', error);
    }
  };

  const startCamera = async () => {
    try {
      setStatusMessage('Starting camera...');
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { 
          width: 1280, 
          height: 720,
          facingMode: 'user'
        } 
      });
      
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      
      setIsCameraActive(true);
      setStatusMessage('Camera active - Position your face in the frame');
    } catch (error) {
      console.error('Error starting camera:', error);
      setStatusMessage('Failed to access camera. Please check permissions.');
      toast.error('Failed to access camera');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraActive(false);
  };

  const captureFrame = () => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    
    if (!canvas || !video) return null;
    
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0);
    
    return canvas.toDataURL('image/jpeg', 0.95);
  };

  const verifyAndLogAttendance = async () => {
    if (!isCameraActive) {
      toast.error('Please start the camera first');
      return;
    }

    if (todayLogged) {
      toast.warning('Attendance already logged today');
      return;
    }

    try {
      setIsVerifying(true);
      setVerificationStatus('verifying');
      setStatusMessage('Capturing image...');

      // Capture current frame
      const currentImageData = captureFrame();
      if (!currentImageData) {
        throw new Error('Failed to capture image');
      }

      setStatusMessage('Checking liveness...');

      // Convert base64 to blob for liveness check
      const currentBlob = await fetch(currentImageData).then(r => r.blob());
      const livenessFormData = new FormData();
      livenessFormData.append('file', currentBlob, 'current.jpg');

      // Check liveness with Python backend
      const livenessResponse = await fetch('http://localhost:8000/api/verify-liveness', {
        method: 'POST',
        body: livenessFormData,
      });

      const livenessResult = await livenessResponse.json();
      
      if (!livenessResult.is_live) {
        setVerificationStatus('failed');
        setStatusMessage(livenessResult.message || 'Liveness check failed');
        toast.error('Liveness check failed - Please use a live camera feed');
        setIsVerifying(false);
        return;
      }

      setStatusMessage('Fetching registered photo...');

      // Get registered photo from database
      const photoResponse = await fetch('/api/user/photo');
      if (!photoResponse.ok) {
        throw new Error('No registered photo found. Please complete registration first.');
      }

      const photoData = await photoResponse.json();
      if (!photoData.photo) {
        throw new Error('No registered photo found');
      }

      setStatusMessage('Verifying face...');

      // Convert registered photo to blob
      const registeredBlob = await fetch(photoData.photo).then(r => r.blob());
      
      // Verify face match
      const verifyFormData = new FormData();
      verifyFormData.append('current_image', currentBlob, 'current.jpg');
      verifyFormData.append('registered_image', registeredBlob, 'registered.jpg');

      const verifyResponse = await fetch('http://localhost:8000/api/verify-face', {
        method: 'POST',
        body: verifyFormData,
      });

      const verifyResult = await verifyResponse.json();

      if (!verifyResult.verified) {
        setVerificationStatus('failed');
        setStatusMessage('Face verification failed - Identity not confirmed');
        toast.error('Face verification failed');
        setIsVerifying(false);
        return;
      }

      setStatusMessage('Logging attendance...');

      // Log attendance in database
      const logResponse = await fetch('/api/attendance/log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: session?.user?.id,
          verificationImage: currentImageData,
          confidence: verifyResult.confidence,
        }),
      });

      if (!logResponse.ok) {
        throw new Error('Failed to log attendance');
      }

      const logData = await logResponse.json();

      setVerificationStatus('success');
      setStatusMessage(`Attendance logged successfully! Welcome, ${session?.user?.name}`);
      setTodayLogged(true);
      toast.success('Attendance logged successfully!');
      
      // Stop camera after success
      setTimeout(() => {
        stopCamera();
      }, 2000);

    } catch (error) {
      console.error('Verification error:', error);
      setVerificationStatus('failed');
      setStatusMessage(error.message || 'Verification failed');
      toast.error(error.message || 'Verification failed');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="min-h-screen bg-linear-to-br from-gray-900 via-black to-gray-900 pt-24 pb-12 px-4 sm:px-6 lg:px-8">
      <ToastContainer position="top-right" theme="dark" />
      
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <div className="flex items-center justify-center mb-4">
            <Clock className="w-12 h-12 text-cyan-500 mr-3" />
            <h1 className="text-4xl sm:text-5xl font-bold">
              Log <span className="bg-linear-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">Attendance</span>
            </h1>
          </div>
          <p className="text-gray-400 text-lg max-w-2xl mx-auto">
            Verify your identity using facial recognition to log your attendance
          </p>
        </motion.div>

        {/* Status Card */}
        {todayLogged && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mb-6 p-4 bg-green-500/10 border border-green-500/30 rounded-xl"
          >
            <div className="flex items-center">
              <CheckCircle className="w-6 h-6 text-green-500 mr-3" />
              <div>
                <p className="text-green-400 font-semibold">Attendance Already Logged</p>
                <p className="text-gray-400 text-sm">You have successfully logged attendance today</p>
              </div>
            </div>
          </motion.div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Camera Section */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-2"
          >
            <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-6 shadow-2xl">
              {/* Camera Display */}
              <div className="relative bg-black rounded-xl overflow-hidden mb-6" style={{ aspectRatio: '16/9' }}>
                <video
                  ref={videoRef}
                  className="w-full h-full object-cover"
                  autoPlay
                  playsInline
                  muted
                />
                <canvas ref={canvasRef} className="hidden" />
                
                {!isCameraActive && (
                  <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
                    <div className="text-center">
                      <Video className="w-20 h-20 text-gray-600 mx-auto mb-4" />
                      <p className="text-gray-500">Camera Off</p>
                    </div>
                  </div>
                )}

                {/* Verification Overlay */}
                <AnimatePresence>
                  {verificationStatus === 'verifying' && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      className="absolute inset-0 bg-black/70 flex items-center justify-center"
                    >
                      <div className="text-center">
                        <Loader2 className="w-16 h-16 text-cyan-500 animate-spin mx-auto mb-4" />
                        <p className="text-white text-lg">Verifying...</p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Status Message */}
              <div className={`p-4 rounded-xl mb-4 ${
                verificationStatus === 'success' ? 'bg-green-500/10 border border-green-500/30' :
                verificationStatus === 'failed' ? 'bg-red-500/10 border border-red-500/30' :
                'bg-gray-700/50'
              }`}>
                <div className="flex items-center">
                  {verificationStatus === 'success' && <CheckCircle className="w-5 h-5 text-green-500 mr-2" />}
                  {verificationStatus === 'failed' && <AlertCircle className="w-5 h-5 text-red-500 mr-2" />}
                  {verificationStatus === 'verifying' && <Loader2 className="w-5 h-5 text-cyan-500 animate-spin mr-2" />}
                  <p className={`${
                    verificationStatus === 'success' ? 'text-green-400' :
                    verificationStatus === 'failed' ? 'text-red-400' :
                    'text-gray-300'
                  }`}>
                    {statusMessage}
                  </p>
                </div>
              </div>

              {/* Control Buttons */}
              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={isCameraActive ? stopCamera : startCamera}
                  disabled={isVerifying}
                  className={`flex items-center justify-center space-x-2 px-6 py-3 rounded-xl font-semibold transition-all ${
                    isCameraActive
                      ? 'bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30'
                      : 'bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-400 border border-cyan-500/30'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  {isCameraActive ? (
                    <>
                      <CameraOff className="w-5 h-5" />
                      <span>Stop Camera</span>
                    </>
                  ) : (
                    <>
                      <Camera className="w-5 h-5" />
                      <span>Start Camera</span>
                    </>
                  )}
                </button>

                <button
                  onClick={verifyAndLogAttendance}
                  disabled={!isCameraActive || isVerifying || todayLogged}
                  className="flex items-center justify-center space-x-2 px-6 py-3 bg-linear-to-r from-cyan-500 to-blue-500 rounded-xl text-white font-semibold hover:shadow-lg hover:shadow-cyan-500/30 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isVerifying ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Verifying...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-5 h-5" />
                      <span>Log Attendance</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </motion.div>

          {/* Info Section */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            {/* User Info */}
            <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-6">
              <div className="flex items-center mb-4">
                <UserIcon className="w-6 h-6 text-cyan-500 mr-2" />
                <h3 className="text-xl font-semibold text-white">Your Info</h3>
              </div>
              <div className="space-y-2">
                <p className="text-gray-400 text-sm">Name</p>
                <p className="text-white font-medium">{session?.user?.name}</p>
                <p className="text-gray-400 text-sm mt-3">Email</p>
                <p className="text-white font-medium">{session?.user?.email}</p>
                <p className="text-gray-400 text-sm mt-3">Role</p>
                <span className="inline-block px-3 py-1 bg-cyan-500/20 text-cyan-400 rounded-lg text-sm font-medium">
                  Student
                </span>
              </div>
            </div>

            {/* Instructions */}
            <div className="bg-gray-800/50 backdrop-blur-sm border border-gray-700 rounded-2xl p-6">
              <h3 className="text-xl font-semibold text-white mb-4">Instructions</h3>
              <ol className="space-y-3 text-gray-400 text-sm">
                <li className="flex items-start">
                  <span className="inline-block w-6 h-6 bg-cyan-500/20 text-cyan-400 rounded-full text-center mr-3 flex-shrink-0">1</span>
                  <span>Click "Start Camera" to activate your webcam</span>
                </li>
                <li className="flex items-start">
                  <span className="inline-block w-6 h-6 bg-cyan-500/20 text-cyan-400 rounded-full text-center mr-3 flex-shrink-0">2</span>
                  <span>Position your face clearly in the camera frame</span>
                </li>
                <li className="flex items-start">
                  <span className="inline-block w-6 h-6 bg-cyan-500/20 text-cyan-400 rounded-full text-center mr-3 flex-shrink-0">3</span>
                  <span>Ensure good lighting and remove any obstructions</span>
                </li>
                <li className="flex items-start">
                  <span className="inline-block w-6 h-6 bg-cyan-500/20 text-cyan-400 rounded-full text-center mr-3 flex-shrink-0">4</span>
                  <span>Click "Log Attendance" to verify and record</span>
                </li>
              </ol>
            </div>

            {/* Today's Date */}
            <div className="bg-linear-to-r from-cyan-500/10 to-blue-500/10 border border-cyan-500/30 rounded-2xl p-6">
              <div className="flex items-center">
                <Calendar className="w-6 h-6 text-cyan-400 mr-3" />
                <div>
                  <p className="text-gray-400 text-sm">Today's Date</p>
                  <p className="text-white font-semibold text-lg">
                    {new Date().toLocaleDateString('en-US', { 
                      weekday: 'long', 
                      year: 'numeric', 
                      month: 'long', 
                      day: 'numeric' 
                    })}
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
