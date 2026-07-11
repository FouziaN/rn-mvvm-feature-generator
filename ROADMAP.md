# Roadmap & Adoption Strategy

Ideas for growing **React Native MVVM Generator** beyond a basic scaffolder into a tool RN developers actually rely on daily.

---

## Part 1 — Feature roadmap

The current extension solves one problem well: generating a consistent MVVM feature folder. Here's where to take it next, grouped by how much effort each one costs.

### Quick wins (days, not weeks)

These build directly on the existing architecture — new templates or small command handlers, no refactoring.

**1. Test file generation**

Emit a `featureName.test.ts` for the ViewModel and a `FeatureNameView.test.tsx` for the View alongside the feature files. A working ViewModel test is literally:

```ts
import { renderHook, act } from '@testing-library/react-native';
import { useProfileViewModel } from './useProfileViewModel';
jest.mock('./profileService');

it('loads data on mount', async () => { /* ... */ });
```

Developers who copy-paste boilerplate for tests are the same ones who never get around to writing them. Shipping tests by default changes the default.

**2. Storybook story generation**

`FeatureNameView.stories.tsx` with a Default story and a Loading story. Storybook for RN has friction; removing one step of that friction matters.

**3. Navigation registration**

Detect `@react-navigation/*` in `package.json`. If present, offer a "Register in stack?" prompt that edits the user's stack navigator file to add the new screen. Skip silently if navigation isn't installed. This is the single most-requested thing RN devs copy-paste.

**4. Feature list & "Open feature"**

A command `RN MVVM: Open Feature` that lists all existing features in a quick pick and jumps to the View file. Turns the extension into a navigation tool, not just a generator — which means people invoke it multiple times a day instead of once per screen.

**5. Snippet library**

Ship `add-screen-to-feature`, `add-action-to-viewmodel`, `add-service-method` snippets triggered via their own mini-commands. Many devs don't need a whole feature — they need one more action on an existing ViewModel.

**6. `.rnmvvmrc.json` — project-level config**

Today, settings live in user-level `settings.json`. Supporting a repo-level config file means a team lead can enforce "we use `src/modules` not `src/features`" once and every contributor inherits it. Huge for adoption in organized teams.

### Medium effort (1–2 weeks)

**7. Custom template packs**

Let users put a `.rnmvvm/templates/` folder in their repo with their own `.ejs` or `.hbs` templates. Discover them at runtime and use them instead of the bundled defaults. This is the single feature that makes the extension survive team preference wars — and every team has preferences.

**8. State adapters**

A one-time `RN MVVM: Configure` command that asks which state strategy the project uses (plain `useState`, Zustand, Redux Toolkit, TanStack Query, Jotai) and generates ViewModels appropriate for that stack. The current template is `useState`-only, which won't match most real codebases.

**9. Convert existing screen to MVVM**

Pick a `.tsx` file → the extension extracts its inline fetch calls into a Service, extracts its `useState`/`useEffect` block into a ViewModel hook, splits out types, and rewrites the original file as a thin View. This is the killer feature for existing codebases that weren't born MVVM — and it's where adoption really explodes, because today most RN teams *can't* adopt MVVM without a painful migration.

**10. Feature tree view**

Contribute a custom Explorer view ("React Native Features") that shows all detected features with their files grouped. Clicking a feature expands to show View / ViewModel / Service / Types with badges for things like "missing tests" or "untyped." Turns the extension into a permanent sidebar presence, not a one-shot command.

**11. Dependency graph**

Run a lightweight static analysis and show arrows: which features call which other features' services. Flag anti-patterns (View importing another feature's ViewModel, circular feature deps). Feature not many scaffolders offer, so it differentiates.

### Larger bets (several weeks)

**12. AI-generated templates**

The extension already runs in VS Code, which means it can call the Anthropic API (or GitHub Copilot's API, or a local Ollama instance). Instead of "enter a feature name," the user enters a description: *"User profile screen with avatar, name, bio, and edit button."* The extension generates realistic types, a service with believable method names, and a View that uses them.

Done well, this is a different category of tool — less "code generator," more "architect pair." The structure stays consistent (still MVVM, still the same folder layout), but the content is specific to the intent.

Key design constraints:
- Always show a diff preview before writing, never apply AI output blind.
- Use the existing templates as the *structural* skeleton and only let the AI fill in names, fields, and method bodies. This keeps outputs predictable and reviewable.
- Let users bring their own API key. Don't bake a proxy.

**13. Multi-feature batch creation**

`RN MVVM: Create Multiple Features` accepts a list (paste or YAML) like:

```yaml
- Profile
- Settings
- Notifications
- Checkout
```

…and generates them all in one pass. Useful during initial project scaffolding when someone's setting up their whole app's skeleton at once.

**14. Cross-platform variants**

A mode that generates `FeatureNameView.ios.tsx` and `FeatureNameView.android.tsx` as thin wrappers around a shared `FeatureNameView.tsx`. Rare but highly appreciated by teams doing significant platform divergence.

**15. Language Server / refactors**

Contribute a Code Action: with the cursor on a component, offer "Extract to MVVM feature." Moves the cursor's component into a proper feature folder, wires up imports, and updates callers. This is real refactor tooling, not just scaffolding — and it's the level where the extension stops being a convenience and starts being critical infrastructure.

---

## Part 2 — How to make it popular

A good extension doesn't sell itself. Here's a playbook aimed specifically at the RN community.

### Position it honestly

"Yet another scaffolder" gets ignored. Lead with the *problem*:

> "Your React Native app works fine. But every new screen starts with 15 minutes of copy-pasting, and the team argues about where state lives. This extension gives you one-command feature creation with a clean MVVM split — so that argument happens once, in the README, instead of in every PR."

Put that on the Marketplace listing, the GitHub README, and any announcement post. People install tools that name their exact pain.

### Make the first-run experience undeniable

Most extensions fail at the first-run step. For this one, that means:

- A 15-second animated GIF at the top of the README showing: command palette → type name → folder appears → files open. GIFs convert browsers into users better than any text description.
- Sensible defaults so a first install with zero config still produces code the user likes. Don't force configuration up front.
- A "Hello Profile" example right in the README — users often read but don't install; the example should make them install.

### Quality signals that move the needle

On the VS Code Marketplace, these are the real ranking inputs:

1. **Install count** — flywheel, you get it by doing everything else right.
2. **Rating & review count** — ask politely inside the extension after a successful generation: *"Happy with the result? Leave a quick rating."* A single prompt, never repeated. Converts a surprising fraction.
3. **Recent activity** — ship small updates every few weeks. Marketplace boosts active extensions.
4. **Keywords** — `react-native`, `mvvm`, `scaffold`, `generator`, `boilerplate`, `architecture`, `typescript` are the high-intent searches. Cover them.
5. **README quality** — the Marketplace renders your README verbatim. Invest in it.

### Communities that actually convert for RN tooling

- **r/reactnative** on Reddit — the [weekly "Show & Tell" thread](https://www.reddit.com/r/reactnative/) is the lowest-friction launch venue. Drop the GIF, the install link, a short description. Don't oversell.
- **Reactiflux Discord** → `#react-native` channel. Same rules.
- **X/Twitter** with `#ReactNative`. Tag a couple of visible RN figures (William Candillon, Catalin Miron, Evan Bacon if it fits Expo's world) *only if* your tool is genuinely useful to them.
- **Dev.to** article: *"How I stopped arguing about folder structure on my RN team."* Long-form posts drive installs for weeks, not days.
- **Hacker News** — only if you have a genuine "Show HN" moment (e.g. the AI feature). HN is unforgiving of anything that smells like marketing.

### Integrations that multiply reach

- **Expo compatibility** — if generated code works in an Expo project out of the box (which it does for this extension), call it out explicitly. Expo is the default RN entry point in 2026.
- **Ignite / `create-expo-app` templates** — reach out to the maintainers of popular RN starter templates and ask if they'd reference the extension in their docs. Template maintainers control where beginners land.
- **React Native Directory** — submit the extension (it accepts tooling, not just libraries).

### Long-term moats

Three things keep a tool installed once the initial hype fades:

1. **Speed.** First-run latency under half a second, always. People uninstall slow tools without thinking.
2. **Safety.** Never lose user code. The overwrite prompt in v0.1 is the floor, not the ceiling — add an undo command that stashes the previous state.
3. **Trust.** Ship on a predictable cadence. Respond to issues within a few days even if you don't fix them. Respect the user's existing code style (read `.prettierrc`, `.editorconfig`, and use them in templates).

### The one-year test

A year from now, the extension has "made it" if a new React Native developer joining a team is told *on day one*: "Install the RN MVVM Generator, that's how we create screens here." That's the bar. Everything on this roadmap should be evaluated against it: does this change make us more or less likely to be the default way teams scaffold features?
