# EURÉSIA - Installation du laboratoire V4.9.2

Point de depart: le commit **local** `42c07a2` sur `feat/culture-g-v3-integration-staging`.

## Ce que contient ce pack

- `app/admin/v4-lab/scoring/page.tsx` : **nouvelle route protegee**. Ne remplace pas le labo V4.7/V4.8.
- `components/admin/scoring-lab-v4-9-2.tsx` : interface interactive responsive.
- `lib/admin/scoring-scenarios-v4-9-2.ts` : 12 profils synthétiques identiques dans leur construction au comparateur C4.
- `lib/admin/scoring-comparison-v4-9-2.ts` : comparateur pur V0.1 / C3 / C4 protegee / V4.9.1.
- `scripts/test-admin-scoring-v4-9-2.mts` : tests de trajectoires, doublons, plafonds, securite structurelle.
- `docs/maintenance/SCORING_V4_9_2_LAB.md` : limites, recette et roadmap.

**Aucun fichier existant a remplacer.** Ce pack n'inclut ni nouveau schema Supabase, ni modification des scores, ni code XP.

## Copie manuelle sur Windows

1. Ouvrir `EURESIA_V4_9_2_SCORING_LAB.zip`.
2. Copier son **contenu** (les dossiers `app`, `components`, `lib`, `scripts`, `docs` et ce document) dans `C:\Users\TitouanPETIT\Dev\euresia`.
3. Conserver l'arborescence ; ne pas placer le dossier de l'archive comme un sous-dossier unique.
4. Ne pas modifier `.env.local`, ne pas faire `git pull`, `git reset`, `git push` ou deployer.

## Verification depuis VS Code, dans un nouveau terminal PowerShell

```powershell
cd C:\Users\TitouanPETIT\Dev\euresia
Test-Path .\app\admin\v4-lab\scoring\page.tsx
node scripts/test-admin-scoring-v4-9-2.mts
npm run check:local
```

Le premier resultat attendu est `True`. La commande Node doit imprimer `PASS V4.9.2` et `check:local` doit terminer sans erreur.

Si le serveur de developpement est actif, l'arreter avec `Ctrl+C` **avant** de compiler :

```powershell
npm run build
$LASTEXITCODE
```

Le code de sortie doit etre `0`.

## Recette navigateur

```powershell
npm run dev
```

Ouvrir, apres connexion avec le compte `owner` ou `admin` :

http://localhost:3000/admin/v4-lab/scoring

- Le profil `Debutant regulier` affiche quatre cartes et une courbe.
- Le curseur change les scores avant/apres chaque mission simulee (par blocs de 3 questions).
- `Specialiste Sciences` doit conserver six domaines inconnus : couverture 1/7, **pas** six scores inventes.
- `Meme question repetee` doit afficher une fiabilite faible et une progression V4.9.1 amortie.
- `Apres la lecon` doit clairement rester experimental et peu fiable.
- Aucun score historique reel n'est reconstitue ici. La route V4.8 reste disponible via le lien `Missions reelles V4.8`.
- Tester le responsive dans Edge : 390, 768 et 1440px.
- Tester en InPrivate : anonyme / joueur ordinaire -> route refusee, owner/admin -> autorise.
- Le navigateur ne doit pas recevoir de cle service-role, secret, e-mail ou identifiant joueur dans le rendu du labo V4.9.2.

## Git (ne pas faire avant verification)

```powershell
git status --short
git diff --check
```

Apres recette, les quatre fichiers du laboratoire, le test et les deux documents pourront etre sauvegardes dans un **commit local uniquement**, en selectionnant explicitement leurs chemins. Les elements non suivis preexistants (recette V4.8 et agregats V4.9.1) ne doivent pas etre inclus par accident.
