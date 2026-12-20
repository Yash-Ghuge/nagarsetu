Nagar Setu
AI-assisted civic issue reporting and resolution

Nagar Setu is a civic issue reporting system with two parts: an Android app for citizens and a web dashboard for municipal administrators and department officers.

A citizen can photograph a local problem, review the issue identified by the app, and submit a report with its details and location. The relevant authority can then review the report, assign it to a department, and update its status. Citizens can follow those updates in the app.

Live dashboard: https://hacknagarsetu.vercel.app/login  [h](https://hacknagarsetu.vercel.app/login)
Android app: Download the latest APK
How it works
1. A citizen opens Nagar Setu and takes a photograph of a civic issue, such as a pothole, damaged road, waterlogging, or another supported problem.
2. The app analyses the image on the device using its local AI detection model. This detection step can run without an internet connection.
3. The citizen reviews the detected issue, adds the required details, and submits the report with the available location information and image evidence.
4. When the device is online, the report is sent to Firebase and becomes available in the authority dashboard.
5. An administrator or the responsible department officer reviews the report and takes action.
6. The department updates the report as Pending, In Progress, Resolved, or Rejected. A rejection must include a reason.
7. The citizen can see the latest status and follow the report's progress in the Android app.
Connectivity: Image detection runs locally. Internet access is needed to submit a report and synchronize it with the dashboard and other users.

The two parts of Nagar Setu
Citizen app — Android
The mobile app is the reporting interface for residents. It supports issue photography, on-device image analysis, report submission, and status tracking. Reports can include the issue category, description, image evidence, and location details where available.
Authority dashboard — Web
The dashboard is used by city administrators and department officers to manage incoming reports. It provides:
- A view of submitted issues and their supporting information.
- Issue details, including available photos, location, and reporter information.
- Department assignment and reassignment.
- Status updates for Pending, In Progress, Resolved, and Rejected reports.
- A required reason when an issue is rejected.
- A report detail view with resolution progress.
- City updates for sharing municipal information.
Access to dashboard sections depends on the signed-in user's role and permissions.
Department handling
The dashboard currently defines these department groups:
Department	Examples of issues
Road	Potholes, damaged carriageways, footpaths, and road signage
Water	Waterlogging, burst pipelines, drainage blockages, and leaks
Electricity	Streetlights, exposed wiring, transformer faults, and outages
Sanitation	Overflowing bins, illegal dumping, street sweeping, and waste collection
The department mapping can be adapted to the structure and responsibilities of the municipal body using the system.
Technology
Area	Technology
Citizen application	Android
Image analysis	On-device YOLO-based detection
Authority dashboard	React, TypeScript, Vite, and Tailwind CSS
Authentication	Firebase Authentication
Database	Cloud Firestore
Media storage	Firebase Storage
Try Nagar Setu
Web dashboard
Open the Nagar Setu dashboard. Dashboard access may require an authorized account.
Android application
1. Open the latest GitHub release.
2. Download nagar-setu.apk from the release assets.
3. Install the APK on an Android device and open Nagar Setu.
Install the app only from the project's official GitHub release page.
Repository information
This repository is used to publish the Android application package. The APK is available under GitHub Releases. The Android source code is not included in this repository.

The authority dashboard is maintained and deployed separately. Its live version is available at https://hacknagarsetu.vercel.app/login.
Maintainer
Yash Ghuge
GitHub: https://github.com/Yash-Ghuge
