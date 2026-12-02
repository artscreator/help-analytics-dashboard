# Help University analytics dashboard (synthetic data)

A static website: the university dashboard, a date-range comparison page and a HELP International School page. Anyone with the link can open it on a desktop, laptop, tablet or phone. There is no sign-in and nothing to install.

```
index.html       university dashboard
compare.html     compare two date ranges side by side
school.html      HELP International School analytics
style.css, common.js, app.js, pipeline.js, reco.js, compare.js, school.js    shared styles and page scripts
data.js, school-data.js, data/*.xlsx                                          demo data and Excel workbooks
scripts/         generate_data.py (university) and generate_school.py (school) rebuild the demo data
robots.txt       asks search engines not to index the site
```

## Preview in VS Code
Open the folder, install the **Live Server** extension, right-click `index.html` and choose Open with Live Server. Or run `npx serve .` in the terminal.

## Deploy: GitHub, then Vercel
1. `git init`, `git add .`, `git commit -m "dashboard"`, create an empty GitHub repo, then `git remote add origin <repo url>` and `git push -u origin main`.
2. At vercel.com/new import the repo. Framework: **Other**. Leave the build command and output directory empty. Deploy.
3. Share the Vercel link. It works on any screen size.

## Phones and tablets
The pages adapt to the screen: a compact period bar with a Filters button, two-column key figures, full-width charts, and tables that scroll sideways with the first column frozen. The site is deliberately **not** an installable app: there is no web app manifest, no service worker and no app icons, and the install prompt is suppressed, so phones open it as a normal web page. (Browsers still let people bookmark any page; that cannot be blocked.)

## Your own data
Settings (gear icon) > **Upload Excel or CSV** on the university dashboard, using the layout of `data/HELP_University_Synthetic_Data.xlsx` (**Download template** is in the same menu). Files are read in the browser and never uploaded to a server. They are kept in that browser only, so the comparison page can use them. **Use demo data** removes them. Other visitors never see your upload. The school page uses its demo data (`data/HELP_International_School_Synthetic_Data.xlsx` shows the layout).

## Privacy note
There is no access control: **anyone who has the link can see everything on the site**, and the data files are public too. That is fine for the synthetic demo data. Before putting real enrolment or sales data on a public link, protect the site (for example with Vercel's Password Protection, available on paid plans) or keep real data out of `data.js` and use the upload instead.

## Regenerate the demo data
`pip install numpy pandas openpyxl`, then `python scripts/generate_data.py` and `python scripts/generate_school.py`.
