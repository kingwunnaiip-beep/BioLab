# Publish BioLab on PythonAnywhere (free)

You get the study library at `https://YOURNAME.pythonanywhere.com/` and the
admin terminal at `https://YOURNAME.pythonanywhere.com/admin/`.

## 1. Create an account
Sign up for a free "Beginner" account at https://www.pythonanywhere.com.
Your username becomes your web address.

## 2. Copy the code
Open **Consoles → Bash** and run:

```bash
git clone https://github.com/kingwunnaiip-beep/BioLab.git
cd BioLab
python3 set_admin_password.py
```

Choose your admin password when asked (typing is hidden).

## 3. Create the web app
1. Go to the **Web** tab → **Add a new web app** → **Next**.
2. Choose **Manual configuration** (not Flask/Django) → pick the newest **Python 3.x** → **Next**.
3. On the Web tab, under **Code**, click the **WSGI configuration file** link.
4. Delete everything in it and paste these two lines (replace `YOURNAME`):

   ```python
   import sys; sys.path.insert(0, "/home/YOURNAME/BioLab")
   from pythonanywhere_wsgi import application
   ```
5. Click **Save**.

## 4. Turn on HTTPS and start
On the Web tab, under **Security**, switch **Force HTTPS** on, then click the
green **Reload** button at the top. Open `https://YOURNAME.pythonanywhere.com/admin/`.

> EU accounts (`eu.pythonanywhere.com`): add this line above the `from ...` line:
> `import os; os.environ["BIOLAB_ORIGIN"] = "https://YOURNAME.eu.pythonanywhere.com"`

## Updating later
```bash
cd ~/BioLab && git pull
```
Then press **Reload** on the Web tab. Student data lives in `~/.biolab-admin`
and is not touched by updates.

## Good to know
- Free sites must be renewed every 3 months: log in and click
  **"Run until 3 months from today"** on the Web tab (you get a reminder email).
- Forgot the password? Run `python3 set_admin_password.py` again, then Reload.
- Backup: download `~/.biolab-admin/school.sqlite3` from the **Files** tab.
