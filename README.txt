PetsCare static site
====================

Open index.html in a browser, or upload the CONTENTS of this folder
to a GitHub Pages repository.

Important:
- This is a static copy. The admin panel, newsletter, and contact
  form need a Node.js server and do not work here.
- To configure the correct URL for canonical tags, sitemap and RSS,
  re-run from the project folder:

    node export-static.js https://username.github.io/repo

  then re-upload the docs folder.

GitHub Pages (easiest):
1. Create a repository on github.com.
2. Upload everything inside this folder to the repo root.
3. Repo Settings -> Pages -> Source: Deploy from a branch -> main / (root).
4. Wait a minute, then open https://username.github.io/repo/
