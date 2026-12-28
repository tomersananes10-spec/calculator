-- 058 — הקשחת bucket recruit-cvs: הגבלת סוגי קבצים server-side
-- מונע העלאת תוכן פעיל (HTML/SVG/JS) שמתחזה לקו"ח. רק PDF/Word מותרים.
-- (מסקירת אבטחה אוטומטית — defense in depth לצד ולידציית ה-client.)

update storage.buckets
set allowed_mime_types = array[
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword'
]
where id = 'recruit-cvs';
