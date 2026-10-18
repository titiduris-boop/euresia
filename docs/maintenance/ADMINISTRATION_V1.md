# Administration Eurésia V1 — accès privé

## Livré
- Page `/admin`, rendu côté serveur avec contrôle d'identité Supabase à chaque visite.
- Table privée `admin_members_v1` avec rôles `owner` et `admin`.
- Table `admin_audit_log_v1` destinée au journal des changements.
- Tableau des 200 derniers signalements : date, motif, commentaire, libellé de question, version et source.
- Filtre par statut et possibilité de passer un signalement à `open`, `reviewing`, `resolved` ou `dismissed`.
- Actions serveur vérifiant le rôle avant chaque écriture.
- Aucune lecture directe des tables d'administration aux rôles anonymes ou authentifiés.

## Autoriser un compte (opération réservée au responsable Supabase)
Aucun administrateur n'est créé automatiquement. Vérifier d'abord l'adresse du **compte utilisé pour se connecter à Eurésia**, et non son compte GitHub, puis ouvrir le SQL Editor Supabase :

```sql
-- Vérifier le compte ciblé avant toute attribution :
select id,email from auth.users where lower(email)=lower('EMAIL_DU_COMPTE_EURESIA');

-- Attribuer explicitement le rôle propriétaire après validation d'identité :
insert into public.admin_members_v1(user_id,role)
select id,'owner' from auth.users
where lower(email)=lower('EMAIL_DU_COMPTE_EURESIA')
on conflict(user_id) do nothing;
```

Le SQL Editor n'est pas exposé dans le jeu. Les utilisateurs ne peuvent pas s'ajouter à cette liste.

## Limites volontairement maintenues
Cette première livraison donne la **modération des signalements**, et non un contrôle général des utilisateurs, emails, secrets, paiement ou infrastructure. Les modules de gestion des comptes, du catalogue et des fonctionnalités devront disposer d'autorisations fines, de confirmations et de journaux d'audit. Ne jamais mettre une clé Supabase `service_role` dans le navigateur.

Le statut des signalements est modifiable, mais les solutions et corrections officielles des questions restent versionnées : une nouvelle version doit être publiée pour corriger un énoncé. Les anciens résultats joueurs ne doivent pas être recalculés.
