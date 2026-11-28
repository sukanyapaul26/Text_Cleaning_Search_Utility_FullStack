TEXT CLEANING AND SEARCH UTILITY - FULL STACK VERSION

Technologies:
- Frontend: HTML, CSS, JavaScript
- Backend: Python with Flask
- Database: SQLite

HOW TO RUN IN VS CODE (WINDOWS)

1. Extract this ZIP file.
2. Open the extracted Text_Cleaning_Search_Utility_FullStack folder in VS Code.
3. In VS Code, click Terminal > New Terminal.
4. Install Flask (one time only):
   python -m pip install -r requirements.txt
5. Start the website:
   python app.py
6. Keep the terminal open. Open Chrome and visit:
   http://127.0.0.1:5000

IMPORTANT:
- Do not double-click templates/index.html. Open the website through the address above while app.py is running.
- The first time app.py runs, it creates text_records.db automatically.
- Saved records are stored in the SQLite database file text_records.db in this project folder.
- To stop the server, click the terminal and press CTRL + C.
- This runs locally on your laptop; it is not a public internet website.

HOW IT WORKS:
The browser frontend sends text to Python Flask using API requests.
Flask performs cleaning and searching, and SQLite stores saved records.
