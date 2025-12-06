import os
import cv2 # type: ignore
import tkinter as tk
import utils
from PIL import Image, ImageTk # type: ignore
from deepface import DeepFace # type: ignore
import datetime
import mediapipe as mp # type: ignore
import numpy as np

class App:
    def __init__(self):
        # initlialize the main window
        self.main_window = tk.Tk()
        # geomtery(widthxheight+x+y)
        self.main_window.geometry("1200x520+350+100")
        
        # Initialize MediaPipe Face Detection and Face Mesh
        self.mp_face_detection = mp.solutions.face_detection
        self.mp_face_mesh = mp.solutions.face_mesh
        self.face_detection = self.mp_face_detection.FaceDetection(min_detection_confidence=0.5)
        self.face_mesh = self.mp_face_mesh.FaceMesh(
            static_image_mode=False,
            max_num_faces=1,
            min_detection_confidence=0.5,
            min_tracking_confidence=0.5
        )
        
        # made the login button by calling the get_button function from utils.py
        # on clicking the button the login function will be called
        self.login_botton_main_window=utils.get_button(self.main_window,
                                                       text="Login",
                                                       color="green",
                                                       command=self.login)
        # place the login button at x=750 and y=200
        self.login_botton_main_window.place(x=750,y=200)
        # made the register new user button by calling the get_button function from utils.py
        # here fg is the color of text on the button
        self.register_new_user_botton_main_window=utils.get_button(self.main_window,
                                                       text="Register New User",
                                                       color="gray",
                                                       command=self.register_new_user,
                                                       fg='black')
        # place the register new user button at x=750 and y=350
        self.register_new_user_botton_main_window.place(x=750,y=400)
        
        # made the logout button by calling the get_button function from utils.py
        self.logout_button_main_window=utils.get_button(self.main_window,
                                                       text="Logout",
                                                       color="red",
                                                       command=self.logout)
        # place the logout button at x=750 and y=500
        self.logout_button_main_window.place(x=750,y=300)

        self.webcam_label=utils.get_img_label(self.main_window)
        self.webcam_label.place(x=10,y=0,width=700,height=500)

        self.add_webcam(self.webcam_label)
        self.db_dir='./db'
        # make the db directory if it does not exist
        if not os.path.exists(self.db_dir):
            os.mkdir(self.db_dir)
        self.log_path='./log.txt'

    def check_liveness(self, frame):
        """
        Check if the face is real using MediaPipe Face Mesh
        Returns True if face appears to be live (3D), False otherwise
        """
        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        results = self.face_mesh.process(rgb_frame)
        
        if not results.multi_face_landmarks:
            return False
        
        # Get face landmarks
        face_landmarks = results.multi_face_landmarks[0]
        
        # Calculate depth variation (simple liveness check)
        # Real faces have depth variation, photos are flat
        z_coords = [landmark.z for landmark in face_landmarks.landmark]
        z_variance = np.var(z_coords)
        
        # If z-variance is too low, it's likely a photo
        # Threshold can be adjusted based on testing
        is_live = z_variance > 0.001
        
        return is_live

    def add_webcam(self,label):
        # check if cap is already defined, if not then open the webcam or use existing
        if 'cap' not in self.__dict__:
            self.cap = cv2.VideoCapture(0)
        self._label=label
        self.process_webcam()

    def process_webcam(self):
        # capture frame-by-frame
        ret,frame=self.cap.read()

        self.most_recent_capture_arr=frame

        # Use MediaPipe to detect faces and draw rectangles
        rgb_frame = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        results = self.face_detection.process(rgb_frame)
        
        # Draw face detection boxes
        if results.detections:
            for detection in results.detections:
                bboxC = detection.location_data.relative_bounding_box
                ih, iw, _ = frame.shape
                x, y, w, h = int(bboxC.xmin * iw), int(bboxC.ymin * ih), \
                             int(bboxC.width * iw), int(bboxC.height * ih)
                cv2.rectangle(frame, (x, y), (x + w, y + h), (0, 255, 0), 2)

        img_=cv2.cvtColor(frame,cv2.COLOR_BGR2RGB)
        # convert the image to PIL format
        self.most_recent_capture_pil=Image.fromarray(img_)
        # convert the PIL image to ImageTk format
        imagetk=ImageTk.PhotoImage(image=self.most_recent_capture_pil)
        # put the image in the label, one frame at a time
        self._label.imgtk=imagetk
        self._label.configure(image=imagetk)
        # repeat after an interval to capture the next frame, like webcam video
        self._label.after(20,self.process_webcam)

    def login(self):
        unknown_image_path='temp.jpg'
        
        # First check for liveness
        if not self.check_liveness(self.most_recent_capture_arr):
            utils.msg_box("Login Failed", "Liveness check failed. Please ensure you're in front of the camera (not a photo).")
            return
        
        cv2.imwrite(unknown_image_path,self.most_recent_capture_arr)
        
        try:
            # Use DeepFace to find matching faces in the database
            dfs = DeepFace.find(img_path=unknown_image_path, 
                               db_path=self.db_dir,
                               model_name='Facenet',
                               enforce_detection=False)
            
            # Check if any matches were found
            if len(dfs) > 0 and len(dfs[0]) > 0:
                # Get the first match
                match = dfs[0].iloc[0]
                # Extract name from the file path (removes .jpg extension)
                identity_path = match['identity']
                name = os.path.splitext(os.path.basename(identity_path))[0]
                utils.msg_box("Login Success","Welcome, {}!".format(name))
                # Log the successful login with timestamp
                with open(self.log_path, 'a') as log_file:
                    log_file.write(f"{datetime.datetime.now()}: {name} logged in successfully.\n")
            else:
                utils.msg_box("Login Failed","User not recognized. Please try again or register as a new user.")
        
        except Exception as e:
            print(f"Error during face recognition: {e}")
            utils.msg_box("Login Failed","User not recognized. Please try again or register as a new user.")
        
        finally:
            # Clean up temporary file
            if os.path.exists(unknown_image_path):
                os.remove(unknown_image_path)

    def register_new_user(self):
        # create a secondary window for registering new user
        self.register_new_user_window=tk.Toplevel(self.main_window)
        self.register_new_user_window.geometry("1200x520+350+100")
        # create accept and try again buttons
        self.accept_button_register_new_user_window=utils.get_button(self.register_new_user_window,
                                                                    text="Accept",
                                                                    color="green",
                                                                    command=self.accept_register_new_user)
        self.accept_button_register_new_user_window.place(x=750,y=300)

        self.try_again_button_register_new_user_window=utils.get_button(self.register_new_user_window,
                                                                    text="Try Again",
                                                                    color="red",
                                                                    command=self.try_again_register_new_user)
        self.try_again_button_register_new_user_window.place(x=750,y=400)
        # create a label to show the webcam feed
        self.capture_label=utils.get_img_label(self.register_new_user_window)
        self.capture_label.place(x=10,y=0,width=700,height=500)
        # capture the most recent frame from webcam and add it to the label
        self.add_img_to_label(self.capture_label)
        # For creating an input box to enter name
        self.entry_text_register_new_user=utils.get_entry_text(self.register_new_user_window)
        self.entry_text_register_new_user.place(x=750,y=150)

        self.text_label_register_new_user=utils.get_text_label(self.register_new_user_window,
                                                               "Please enter your name:")
        self.text_label_register_new_user.place(x=750,y=70)

    def try_again_register_new_user(self):
        self.register_new_user_window.destroy()

    def add_img_to_label(self,label):
        # convert the most recent capture to ImageTk format
        imagetk=ImageTk.PhotoImage(image=self.most_recent_capture_pil)
        # put the image in the label
        label.imgtk=imagetk
        label.configure(image=imagetk)

        self.register_new_user_capture=self.most_recent_capture_arr.copy()

    def accept_register_new_user(self):
        # to get the name entered by the user and end-1c is to remove the last newline character
        # added by default by the text widgets(1.0=line 1, character 0)
        name=self.entry_text_register_new_user.get(1.0,"end-1c")
        
        # Check for liveness before registering
        if not self.check_liveness(self.register_new_user_capture):
            utils.msg_box("Registration Failed", "Liveness check failed. Please ensure you're in front of the camera (not a photo).")
            return
        
        cv2.imwrite(os.path.join(self.db_dir, '{}.jpg'.format(name)), self.register_new_user_capture)
        # use util function to show message box
        utils.msg_box("Success","User {} registered successfully".format(name))
        self.register_new_user_window.destroy()

    def logout(self):
        # Log the logout action
        utils.msg_box("Logout","You have been logged out successfully.")
        
    def start(self):
        # to start the application
        self.main_window.mainloop()

if __name__ == "__main__":
    app = App()
    app.start()