# Plateforme BDE Platinium

Tableau de bord du BDE : agenda, rétroplannings par pôle, jauges d'avancement, posts de la com, boîte à idées, trésorerie et RH (admin).

- Site statique : `index.html` (GitHub Pages)
- Base et règles d'accès : Supabase, projet « BDE Inseec » (`supabase/schema.sql`)
- Comptes : un compte partagé par pôle + un compte admin. Chaque pôle modifie seulement ses données et voit les autres en lecture seule ; trésorerie, RH et récap du vendredi sont réservés à l'admin (règles RLS côté base).
