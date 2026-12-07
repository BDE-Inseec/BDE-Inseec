# Plateforme BDE Platinium

Tableau de bord du BDE : agenda, rétroplannings par pôle, jauges d'avancement, posts de la com, idées avec avis 👍/👎, prise de RDV avec le président, trésorerie, gestion des RDV et récap du vendredi (admin).

- Site statique : `index.html` (GitHub Pages)
- Base et règles d'accès : Supabase, projet « BDE Inseec » (`supabase/schema.sql`)
- Comptes : un compte partagé par pôle + un compte admin. Chaque pôle modifie seulement ses données et voit les autres en lecture seule ; trésorerie, RDV et récap du vendredi sont réservés à l'admin (règles RLS côté base).
- Sur mobile, la photo de profil ouvre un menu : proposer une idée, prendre RDV, accès admin, déconnexion.
