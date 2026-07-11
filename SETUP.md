# Setup & Publishing Guide

Everything you need to run, test, package, and ship **React Native MVVM Generator**.

---

## 1. Prerequisites

| Tool | Version | Why |
|------|---------|-----|
| Node.js | ≥ 18.x | Runs the TypeScript compiler and VS Code's extension host. |
| npm | ≥ 9.x | Ships with Node 18+. |
| VS Code | ≥ 1.85 | Matches the `engines.vscode` declared in `package.json`. |
| Git | any recent | Only needed if you plan to push to GitHub / publish. |

Check:

```bash
node -v   # v18.x or newer
npm -v    # 9.x or newer
code -v   # 1.85 or newer
```

---

## 2. First-time setup

```bash
git clone <your-repo-url> react-native-mvvm-generator
cd react-native-mvvm-generator
npm install
```

That installs `typescript`, `@types/vscode`, `@types/node`, ESLint, and `@vscode/vsce`.

Compile once to make sure everything builds:

```bash
npm run compile
```

You should see an `out/` folder appear with `extension.js` and friends. If `tsc` complains, don't continue — fix the errors first.

---

## 3. Run the extension locally (F5)

This is the tight inner loop you'll use while developing.

1. Open the project folder in VS Code: `code .`
2. Press **F5** (or Run → Start Debugging).
3. VS Code compiles via the `preLaunchTask` and launches a second window titled **[Extension Development Host]**.
4. In that second window, **open a React Native project** (or any folder — the extension doesn't strictly require RN).
5. Run the command:
   - `Ctrl/Cmd + Shift + P` → **RN MVVM: Create Feature**
   - Type a feature name → Enter → pick TypeScript → done.
6. Check the generated folder under `src/features/<FeatureName>/`.
7. Watch the **React Native MVVM** output channel (View → Output → pick it from the dropdown) for logs.

### While iterating

- Edit any file under `src/`.
- In the Extension Development Host window, press `Ctrl/Cmd + R` to reload it with your new code.
- Alternatively run `npm run watch` in a terminal so compilation happens on save — then you only need to reload the host window.

### Common F5 gotchas

| Symptom | Fix |
|---------|-----|
| "Cannot find module 'vscode'" in the editor | You skipped `npm install`. Run it. |
| F5 launches but the command doesn't appear | Check `out/extension.js` exists. If not, `npm run compile`. |
| Command runs but nothing is created | Open the output channel — the generator logs every skip. Likely a path / overwrite policy issue. |
| Extension shows as activated but stale | You edited code without reloading. Press `Ctrl/Cmd + R` in the Extension Development Host. |

---

## 4. Manual smoke tests

Before packaging, run through this checklist in the Extension Development Host:

- [ ] **Command Palette path:** Create `Profile` in `src/features`. Verify all 5 files exist.
- [ ] **Right-click path:** Right-click a folder → *Create Feature in This Folder* → create `Dashboard`. Verify the feature lands directly under the clicked folder (no base-folder prompt appears).
- [ ] **Name validation:** Try empty name, `123Feature`, `My Feature!` — each should be rejected with a clear message.
- [ ] **Casing:** Create `user-settings` and confirm you get `UserSettings/UserSettingsView.tsx`, `userSettingsService.ts`, etc.
- [ ] **Language switch:** Set `rnMvvm.language` to `"javascript"` and generate — you should get `.jsx`/`.js` files.
- [ ] **Overwrite prompt:** Generate `Profile` twice. Second run should show the overwrite dialog.
- [ ] **Overwrite=skip config:** Set `rnMvvm.overwritePolicy` to `"skip"`, regenerate an existing feature, confirm log says "Skipped existing file" and nothing changed.
- [ ] **No workspace:** Close all folders in the host window, run the command — you should see a clean error message, no crash.

---

## 5. Package into a `.vsix`

A `.vsix` is the installable bundle. You need one whether you're sharing with coworkers or publishing to the Marketplace.

Install the packaging CLI once:

```bash
npm install -g @vscode/vsce
```

(You can also use `npx @vscode/vsce ...` if you prefer not to install globally.)

Package it:

```bash
npm run package
# equivalent to: vsce package
```

This produces `react-native-mvvm-generator-0.1.0.vsix` at the project root.

### Pre-package checklist

- [ ] Update `publisher` in `package.json` from `"your-publisher-id"` to your actual Marketplace publisher name.
- [ ] Update the `repository`, `bugs`, and `homepage` URLs.
- [ ] Add an `assets/icon.png` (128×128 PNG). If you haven't drawn one yet, comment out the `icon` field — `vsce` will refuse to package without the file.
- [ ] Bump the version in `package.json` if you've already published `0.1.0`.
- [ ] Write a short `CHANGELOG.md`. VS Code surfaces it on the extension's page.

### Install the `.vsix` locally for final verification

```bash
code --install-extension react-native-mvvm-generator-0.1.0.vsix
```

Or in the VS Code UI: Extensions view → `...` menu → **Install from VSIX…**. Reload, try the command from a *normal* VS Code window (not the Extension Development Host) to catch any bundling issues.

---

## 6. Publish to the VS Code Marketplace

### One-time: create a publisher

1. Go to <https://marketplace.visualstudio.com/manage>.
2. Sign in with a Microsoft account (use a work/team account if this is an org extension).
3. Create a **publisher**. The ID you choose goes into `package.json` → `publisher`.

### One-time: create a Personal Access Token (PAT)

`vsce` authenticates against Azure DevOps, not the Marketplace directly.

1. Sign in at <https://dev.azure.com/>.
2. Top-right user menu → **Personal access tokens** → **New Token**.
3. Configure the token:
   - **Organization:** *All accessible organizations*.
   - **Expiration:** pick a reasonable window (90 days–1 year).
   - **Scopes:** click *Show all scopes*, scroll to **Marketplace**, check **Manage**.
4. Copy the token. You won't see it again.

Authenticate `vsce`:

```bash
vsce login <your-publisher-id>
# paste the PAT when prompted
```

### Publish

From the project root:

```bash
npm run publish
# equivalent to: vsce publish
```

Or with an automatic version bump:

```bash
vsce publish patch   # 0.1.0 → 0.1.1
vsce publish minor   # 0.1.0 → 0.2.0
vsce publish major   # 0.1.0 → 1.0.0
```

`vsce` will package, upload, and update the Marketplace listing. Propagation to the Marketplace UI usually takes a minute or two.

### Pre-publish gotchas

| Issue | Fix |
|-------|-----|
| `Missing publisher name` | Fill in `publisher` in `package.json`. |
| `Make sure to edit the README.md file before publishing` | `vsce` rejects the default template README. Since we wrote our own, this shouldn't fire — but if it does, delete any lingering placeholder text. |
| `ERROR A 'repository' field is missing` | Fill in the `repository.url` field. |
| PAT rejected | Verify the scope is **Marketplace: Manage**, not just **Acquire**. Tokens with the wrong scope fail silently-ish. |
| Icon missing | Either add `assets/icon.png` or remove the `icon` field. |

---

## 7. Publishing to Open VSX (optional but recommended)

[Open VSX](https://open-vsx.org/) is the marketplace used by VSCodium, Cursor, Gitpod, and other non-Microsoft VS Code forks. React Native developers on those editors can't install from the Microsoft Marketplace, so mirroring here roughly doubles your reachable audience.

```bash
npm install -g ovsx
# create an account + token at https://open-vsx.org/user-settings/tokens
ovsx publish react-native-mvvm-generator-0.1.0.vsix -p <your-open-vsx-token>
```

---

## 8. CI/CD (optional)

A minimal GitHub Actions workflow that publishes on every tag push. Save as `.github/workflows/publish.yml`:

```yaml
name: Publish Extension

on:
  push:
    tags:
      - 'v*'

jobs:
  publish:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
      - run: npm ci
      - run: npm run compile
      - run: npx @vscode/vsce publish -p ${{ secrets.VSCE_PAT }}
      - run: npx ovsx publish -p ${{ secrets.OVSX_PAT }}
```

Add `VSCE_PAT` and `OVSX_PAT` as repository secrets. Then:

```bash
npm version patch
git push --follow-tags
```

…and the extension publishes itself.

---

## 9. Post-publish

- Share the Marketplace URL: `https://marketplace.visualstudio.com/items?itemName=<publisher>.react-native-mvvm-generator`.
- Drop a short announcement in:
  - [r/reactnative](https://www.reddit.com/r/reactnative/)
  - [Reactiflux](https://www.reactiflux.com/) → `#react-native`
  - X/Twitter with the `#ReactNative` tag
- Add a badge to your GitHub README: `https://vsmarketplacebadges.dev/version/<publisher>.react-native-mvvm-generator.png`
