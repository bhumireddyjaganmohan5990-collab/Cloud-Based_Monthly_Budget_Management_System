Cloud-Based Monthly Budget Management System
A browser-based prototype for the Software Engineering project described in `SE\\\\\\\_TEAM17\\\\\\\_Project\\\\\\\_Report.pdf`.
Project features
Add and view monthly income records.
Add, search and delete expense records.
Create expense categories and set monthly category budgets.
Set an overall monthly spending limit and alert threshold.
View near-limit and exceeded-budget alerts.
Compare planned and actual spending in a chart.
Create savings goals and add contributions.
Copy category budgets from the previous month.
Export monthly transactions as CSV and print the page.
Save prototype data in the browser using `localStorage`.
Folder structure
```text
Cloud\\\\\\\_Based\\\\\\\_Monthly\\\\\\\_Budget\\\\\\\_Management\\\\\\\_System/
├── Documentation/
│   └── SE\\\\\\\_TEAM17\\\\\\\_Project\\\\\\\_Report.pdf
├── Source code/
│   ├── index.html
│   ├── style.css
│   ├── script.js
│   └── README.md
└── Presentations/
    └── README.md
```
How to run
Extract the project folder.
Open `Source code/index.html` in a modern browser (Chrome, Edge or Firefox).
Add income, expenses, budgets and savings goals to try the prototype.
Data is stored in the same browser on the same device.
An internet connection is needed to load the Chart.js library from its CDN. The other core screens and forms are plain HTML, CSS and JavaScript.
Important implementation note
The report describes a cloud-based system and suggests a backend such as Django/Flask or Spring Boot, a database such as MySQL/PostgreSQL, cloud hosting, secure authentication and role-based access control. This submission is a front-end demonstration prototype only. It uses browser `localStorage`; it does not implement a real cloud server, database, account registration/login, administrator roles, encrypted server storage, or multi-device synchronization. Do not use real or sensitive financial information in this demo.
Main files
`index.html` — page structure and forms.
`style.css` — responsive layout and styling.
`script.js` — budget calculations, records, alerts, savings goals, chart and CSV export.
