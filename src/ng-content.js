/* ================= Angular in Depth: course content ================= */
const COURSE = {
  key: "ng-course",
  title: "Angular in Depth",
  tagline: "Signals, RxJS, change detection, performance and testing",
  accent: ["#b4235a", "#fbe3ec", "#ec7aa4", "#3a1424"],
  head: '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>Angular in Depth</title>',
  heroEyebrow: "Modern Angular, properly",
  heroTitle: "Understand Angular, don't just use it",
  heroText: "16 lessons on standalone components, signals, dependency injection, RxJS, change detection, forms, architecture and testing, with real fleet-app examples. Finish by refactoring a slow screen.",
  cheers: ["Fewer re-renders, happier users.", "That's how seniors read Angular code.", "No more mystery subscriptions.", "Change detection: understood."],
  levels: [{ name: "Template Writer", xp: 0 }, { name: "Component Builder", xp: 120 }, { name: "Signal Wrangler", xp: 280 }, { name: "Stream Tamer", xp: 450 }, { name: "Performance Hunter", xp: 650 }, { name: "Angular Lead", xp: 850 }],
  shuffleQuizzes: true,
  widgets: {},
  acts: {},
  units: [
{ id: "u1", title: "Unit 1 · Modern building blocks", name: "Components and state", blurb: "Standalone components, control flow, signals and DI.", badge: "Modern Angular",
  lessons: [
  { id: "ng1", title: "Standalone components and control flow", sub: "The modern Angular baseline", minutes: 12, goal: "Write components the way current Angular expects: standalone, with @if/@for and input()/output().",
    blocks: [
      { t: "story", title: "Less ceremony, same power", text: [
        "Older Angular needed an NgModule for everything. Modern Angular uses <b>standalone components</b>: each component imports exactly what it uses. Less boilerplate, easier lazy loading, clearer dependencies.",
        "Templates got <b>built-in control flow</b> (<code>@if</code>, <code>@for</code>, <code>@switch</code>, <code>@defer</code>) and components got function-based <code>input()</code>, <code>output()</code> and <code>model()</code>, which work naturally with signals." ] },
      { t: "code", title: "A modern component", code: `@Component({
  selector: 'app-vessel-list',
  imports: [VesselCard],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: \`
    @if (vessels().length === 0) {
      <p>No vessels match.</p>
    } @else {
      @for (v of vessels(); track v.id) {
        <app-vessel-card [vessel]="v" (select)="picked.emit(v.id)" />
      }
    }
  \`
})
export class VesselList {
  vessels = input.required<Vessel[]>();
  picked = output<string>();
}`, lang: "ts", note: "In recent Angular versions <code>standalone: true</code> is the default, so you don't need to write it." },
      { t: "quiz", id: "ng1-x1", q: "Why is <code>track v.id</code> required in <code>@for</code>?", options: ["Style rule only", "So Angular can reuse DOM elements for the same item instead of recreating them when the list changes", "It sorts the list", "It's for SSR"], answer: 1, explain: "Tracking by a stable id keeps DOM work (and component state) minimal. Tracking by index or object identity after refetching recreates everything." },
      { t: "match", id: "ng1-m1", title: "Old → new", prompt: "Match each old pattern to its modern form.", pairs: [["*ngIf", "@if"], ["*ngFor + trackBy", "@for (...; track id)"], ["@Input() vessel", "vessel = input<Vessel>()"], ["@Output() select = new EventEmitter()", "select = output<string>()"], ["NgModule declarations", "imports: [...] on a standalone component"]], explain: "Angular ships migrations (ng generate @angular/core:...) for most of these." },
      { t: "points", items: ["Standalone components import what they use.", "@if/@for/@switch/@defer in templates; always track by a stable id.", "input()/output()/model() are signal-friendly."] },
      { t: "task", id: "ng1-t", text: "Pick one component in your app and list what it would need to become standalone with the new control flow." }
    ] },
  { id: "ng2", title: "Signals", sub: "signal, computed, effect, linkedSignal", minutes: 14, goal: "Model component state with signals and know when (not) to use effect.",
    blocks: [
      { t: "story", title: "A spreadsheet in your component", text: [
        "A <b>signal</b> is a value that tells Angular when it changes. A <b>computed</b> is like a spreadsheet formula: it recalculates only when the cells it reads change, and only when someone reads it.",
        "An <b>effect</b> runs side effects (logging, saving to localStorage, calling a non-Angular library) when signals change. It's the most misused piece: don't use it to copy one signal into another. That's what computed is for." ] },
      { t: "code", title: "State with signals", code: `export class VesselFilter {
  vessels = input.required<Vessel[]>();
  flag = signal<string | null>(null);
  search = signal('');

  visible = computed(() => {
    const f = this.flag(), q = this.search().toLowerCase();
    return this.vessels().filter(v =>
      (!f || v.flag === f) && v.name.toLowerCase().includes(q));
  });
  count = computed(() => this.visible().length);

  // A writable value that resets when its source changes
  selectedId = linkedSignal(() => this.visible()[0]?.id ?? null);

  constructor() {
    effect(() => localStorage.setItem('flag', this.flag() ?? ''));   // side effect: OK
  }
}`, lang: "ts" },
      { t: "spot", id: "ng2-sp", title: "Spot the signal mistakes", prompt: "Click every line that misuses signals.", hint: "Look for mutation, effects that copy state, and reading signals without calling them.", lines: [
        ["items = signal<Item[]>([]);", false, ""],
        ["total = computed(() => this.items().reduce((s, i) => s + i.qty, 0));", false, ""],
        ["add(i: Item) { this.items().push(i); }", true, "Mutating the array in place doesn't notify anyone. Use this.items.update(list => [...list, i])."],
        ["effect(() => { this.count.set(this.items().length); });", true, "Copying state with an effect. Use count = computed(() => this.items().length)."],
        ["clear() { this.items.set([]); }", false, ""],
        ["@if (items.length > 0) { ... }", true, "items is a signal: call it, items().length."]] },
      { t: "quiz", id: "ng2-x1", q: "When does a <code>computed</code> recalculate?", options: ["Every change detection cycle", "Only when a signal it read last time changed, and only when it's read again", "Every second", "Only once"], answer: 1, explain: "It's lazy and memoized, which is why computed is cheap." },
      { t: "quiz", id: "ng2-x2", q: "Which is a good use of <code>effect</code>?", options: ["Setting another signal from this one", "Syncing a value to localStorage or a third-party chart library", "Calculating a total", "Filtering a list"], answer: 1, explain: "Effects are for leaving the signal world, not for deriving state." },
      { t: "points", items: ["signal = state; computed = derived; effect = side effects only.", "Never mutate signal values in place: set/update with new objects.", "linkedSignal for writable state that resets with its source."] },
      { t: "task", id: "ng2-t", text: "Find one component with a BehaviorSubject or a manual 'recalculate' method and sketch it with signal + computed." }
    ] },
  { id: "ng3", title: "Dependency injection that scales", sub: "inject(), providers, scopes, tokens", minutes: 12, goal: "Control where services live and how many copies exist.",
    blocks: [
      { t: "story", title: "Who gets which copy?", text: [
        "Angular's DI is a tree of injectors. A service <code>providedIn: 'root'</code> has one copy for the whole app. A service in a component's <code>providers</code> gets a fresh copy for that component and its children, which is perfect for per-screen state like a wizard or an edit form.",
        "<code>inject()</code> works in constructors, field initializers and factory functions, which makes functional guards, interceptors and resolvers simple." ] },
      { t: "code", title: "Scopes and tokens", code: `@Injectable({ providedIn: 'root' })
export class VesselApi { private http = inject(HttpClient); /* one per app */ }

@Injectable()
export class InspectionDraft { answers = signal<Record<string, string>>({}); }

@Component({ providers: [InspectionDraft], /* new draft per screen */ ... })
export class InspectionPage { draft = inject(InspectionDraft); }

// Config without a class
export const API_BASE = new InjectionToken<string>('API_BASE');
bootstrapApplication(App, { providers: [
  { provide: API_BASE, useValue: environment.apiBase },
  provideHttpClient(withInterceptors([authInterceptor])),
]});

// Functional interceptor
export const authInterceptor: HttpInterceptorFn = (req, next) =>
  next(req.clone({ setHeaders: { Authorization: 'Bearer ' + inject(Auth).token() } }));`, lang: "ts" },
      { t: "scenario", id: "ng3-c1", title: "The leaking wizard", prompt: "Users open the inspection wizard for vessel A, leave, open it for vessel B, and see A's answers. The draft service is <code>providedIn: 'root'</code>. Best fix?", choices: [
        ["Manually reset the service in ngOnInit", false, "Works until someone forgets. It's still shared state."],
        ["Provide the draft service in the wizard component's providers, so each wizard gets a fresh instance destroyed with it", true, "Scope state to the screen that owns it."],
        ["Store answers in localStorage", false, "Same sharing problem, plus stale data."]] },
      { t: "quiz", id: "ng3-x1", q: "What is an InjectionToken for?", options: ["Auth tokens", "Injecting things that aren't classes, like config values or functions", "Lazy loading", "Testing only"], answer: 1, explain: "It gives a typed key for non-class dependencies." },
      { t: "points", items: ["root = one per app; component providers = one per component subtree.", "inject() enables functional guards/interceptors.", "InjectionToken for config and non-class deps."] },
      { t: "task", id: "ng3-t", text: "Find a root service that holds per-screen state. Should it be component-scoped?" }
    ] }
  ] },
{ id: "u2", title: "Unit 2 · Streams", name: "RxJS without fear", blurb: "Operators that matter, and signals + RxJS together.", badge: "Stream Tamer",
  lessons: [
  { id: "ng4", title: "RxJS essentials", sub: "The operators you actually need", minutes: 15, goal: "Pick the right flattening operator and never leak subscriptions.",
    blocks: [
      { t: "story", title: "Signals for state, RxJS for events over time", text: [
        "Signals are great for \"what is the value now\". RxJS shines for \"things happening over time\": typing, websockets, retries, polling, cancelling old requests.",
        "Most bugs come from picking the wrong <b>flattening operator</b>: what should happen when a new request starts while the old one is still running?" ] },
      { t: "table", title: "The four flattening operators", head: ["Operator", "When a new value arrives…", "Use for"], rows: [
        ["<code>switchMap</code>", "Cancels the previous inner request", "Search-as-you-type, route params"],
        ["<code>concatMap</code>", "Queues it until the previous finishes", "Saves that must happen in order"],
        ["<code>mergeMap</code>", "Runs all in parallel", "Independent uploads"],
        ["<code>exhaustMap</code>", "Ignores it while one is running", "Submit/login button double-clicks"]] },
      { t: "match", id: "ng4-m1", title: "Pick the operator", prompt: "Match each situation.", pairs: [["Vessel search box: only the latest query matters", "switchMap"], ["Offline queue of noon-report saves, order matters", "concatMap"], ["\"Save\" button users double-click", "exhaustMap"], ["Upload 10 photos at once", "mergeMap"]], explain: "Ask: cancel, queue, parallel, or ignore?" },
      { t: "code", title: "Search done right", code: `results = toSignal(
  this.searchControl.valueChanges.pipe(
    debounceTime(300),
    map(q => q.trim()),
    distinctUntilChanged(),
    switchMap(q => this.api.search(q).pipe(
      catchError(() => of([]))          // keep the stream alive after an error
    )),
  ),
  { initialValue: [] }
);
// Manual subscriptions: clean up automatically
this.socket.events$.pipe(takeUntilDestroyed()).subscribe(e => this.onEvent(e));`, lang: "ts", note: "catchError inside switchMap: an error in one search doesn't kill the whole stream." },
      { t: "quiz", id: "ng4-x1", q: "Where should catchError go in a search stream?", options: ["At the very end, after switchMap", "Inside the switchMap, on the inner request", "Before debounceTime", "Nowhere"], answer: 1, explain: "Outside, the first error completes the outer stream and search stops working." },
      { t: "points", items: ["switchMap cancel, concatMap queue, mergeMap parallel, exhaustMap ignore.", "catchError on the inner observable.", "takeUntilDestroyed or toSignal/async pipe: no manual unsubscribe."] },
      { t: "task", id: "ng4-t", text: "Search your code for <code>.subscribe(</code> in components. Is every one cleaned up?" }
    ] },
  { id: "ng5", title: "Signals + RxJS together", sub: "toSignal, toObservable, resource, httpResource", minutes: 12, goal: "Bridge the two worlds cleanly.",
    blocks: [
      { t: "story", title: "Two tools, one bridge", text: [
        "<code>toSignal()</code> turns an observable into a signal (subscribes and unsubscribes for you). <code>toObservable()</code> goes the other way, so you can use RxJS operators on signal changes.",
        "Newer Angular versions add <b>resource</b> APIs (<code>resource</code>, <code>rxResource</code>, <code>httpResource</code>) that load async data from signals with loading/error state built in. Check your Angular version: some of these were still experimental or developer preview for a while." ] },
      { t: "code", title: "Load data when a signal changes", code: `vesselId = input.required<string>();

// Option A: RxJS bridge (stable everywhere)
vessel = toSignal(
  toObservable(this.vesselId).pipe(switchMap(id => this.api.getVessel(id))),
  { initialValue: undefined }
);

// Option B: resource API (newer Angular)
vesselRes = httpResource<Vessel>(() => \`/api/vessels/\${this.vesselId()}\`);
// template: @if (vesselRes.isLoading()) {...} @else if (vesselRes.error()) {...}
//           @else { {{ vesselRes.value()?.name }} }`, lang: "ts" },
      { t: "quiz", id: "ng5-x1", q: "What does <code>toSignal(obs$)</code> handle for you?", options: ["Retries", "Subscribing and unsubscribing tied to the component's lifetime", "Caching on disk", "Error toasts"], answer: 1, explain: "No manual subscription to forget." },
      { t: "points", items: ["toSignal / toObservable bridge the worlds.", "Resource APIs give loading/error/value from signals (check your version).", "Signals for state, RxJS for complex timing."] },
      { t: "task", id: "ng5-t", text: "Check your project's Angular version and which resource APIs are stable in it." }
    ] }
  ] },
{ id: "u3", title: "Unit 3 · Fast and solid", name: "Performance, forms, architecture", blurb: "Change detection, forms, app structure.", badge: "Performance Hunter",
  lessons: [
  { id: "ng6", title: "Change detection and performance", sub: "OnPush, zoneless, @defer, bundles", minutes: 15, goal: "Know why a screen is slow and fix it.",
    blocks: [
      { t: "story", title: "Who checks what, and when", text: [
        "Classic Angular uses <b>zone.js</b> to notice any async event (click, timer, HTTP) and then checks the component tree for changes. With the default strategy it checks everything; big trees get slow.",
        "<b>OnPush</b> components are only checked when an input changes (by reference), an event fires inside them, an async pipe emits, or a signal they read changes. <b>Zoneless</b> Angular drops zone.js and relies on signals and explicit notifications. That's the direction Angular is heading." ] },
      { t: "sort", id: "ng6-s1", title: "Speeds up or slows down?", prompt: "Sort these.", buckets: ["Faster", "Slower"], short: ["Faster", "Slower"], items: [
        ["Calling a method in the template: <code>{{ formatDate(v.lastPort) }}</code> on 2,000 rows", 1, "Runs on every check. Use a pure pipe or computed."],
        ["OnPush + signals in leaf components", 0, "Only checked when their data really changes."],
        ["<code>@for</code> with <code>track $index</code> on a list that is refetched", 1, "Index tracking still rebuilds items when positions shift. Track ids."],
        ["<code>@defer (on viewport)</code> for a heavy chart below the fold", 0, "Code and rendering load only when needed."],
        ["Mutating an array input in place under OnPush", 1, "Same reference: the child never updates (a bug, not just slow)."],
        ["Virtual scrolling (CDK) for 10,000 rows", 0, "Only visible rows exist in the DOM."],
        ["Importing all of a big library for one function", 1, "Bigger bundle, slower start."]],
        explain: "Measure first with Angular DevTools' profiler, then fix the biggest cost." },
      { t: "code", title: "Defer heavy UI", code: `@defer (on viewport; prefetch on idle) {
  <app-fuel-chart [data]="fuel()" />
} @placeholder (minimum 200ms) {
  <div class="chart-skeleton"></div>
} @loading {
  <app-spinner />
}`, lang: "html" },
      { t: "quiz", id: "ng6-x1", q: "Under OnPush, a parent does <code>this.vessels.push(v)</code> on an array passed to a child. What happens?", options: ["Child updates", "Child doesn't update: same reference, so no input change", "Error thrown", "App reloads"], answer: 1, explain: "Create a new array (or use signals) so the change is visible." },
      { t: "points", items: ["OnPush everywhere you can; signals make it easy.", "No method calls in hot templates: pure pipes or computed.", "@defer and virtual scroll for heavy UI.", "Profile with Angular DevTools before optimising."] },
      { t: "task", id: "ng6-t", text: "Profile your slowest screen with Angular DevTools and note the component that takes the most time." }
    ] },
  { id: "ng7", title: "Forms that don't fight you", sub: "Typed reactive forms, validators", minutes: 12, goal: "Build typed, validated forms with clean error handling.",
    blocks: [
      { t: "story", title: "Typed forms catch bugs early", text: [
        "Reactive forms are typed: <code>form.value.eta</code> has a real type, and typos fail at compile time. Use <code>NonNullableFormBuilder</code> so reset returns to defaults, not null.",
        "Put rules in validators (sync and async), show errors only after the user touched a field, and always validate again on the server." ] },
      { t: "code", title: "A typed form with a cross-field rule", code: `private fb = inject(NonNullableFormBuilder);

form = this.fb.group({
  port: ['', [Validators.required, Validators.pattern(/^[A-Z]{5}$/)]],   // UN/LOCODE
  eta: ['', Validators.required],
  etd: ['', Validators.required],
}, { validators: etdAfterEta });

function etdAfterEta(g: AbstractControl): ValidationErrors | null {
  const { eta, etd } = g.value;
  return eta && etd && etd < eta ? { etdBeforeEta: true } : null;
}

save() {
  if (this.form.invalid) { this.form.markAllAsTouched(); return; }
  this.api.saveCall(this.form.getRawValue());
}`, lang: "ts", note: "Recent Angular versions also have experimental signal-based forms. Fine to explore; check its status in your version before using in production." },
      { t: "quiz", id: "ng7-x1", q: "Where does a rule like \"ETD must be after ETA\" belong?", options: ["In each field's validator", "A group-level validator (and again on the server)", "In the submit button's disabled condition only", "In CSS"], answer: 1, explain: "Cross-field rules live on the group; the server is the final check." },
      { t: "points", items: ["Typed reactive forms + NonNullableFormBuilder.", "Cross-field rules as group validators.", "markAllAsTouched on submit; validate on the server too."] },
      { t: "task", id: "ng7-t", text: "Find one form using untyped FormGroup or <code>any</code> and type it." }
    ] },
  { id: "ng8", title: "State and architecture", sub: "Folders, smart/dumb, lazy routes, stores", minutes: 13, goal: "Structure a growing app so features stay independent.",
    blocks: [
      { t: "story", title: "Features, not file types", text: [
        "Group code by <b>feature</b> (vessels, crew, inspections), not by type (all components in one folder). Each feature has its routes, pages, components and services, and is <b>lazy loaded</b>.",
        "Pages (\"smart\") fetch data and hold state; UI components (\"presentational\") take inputs and emit outputs. For state, start with signals in services. Reach for a store (NgRx SignalStore or NgRx Store) when many features share complex state." ] },
      { t: "code", title: "Lazy feature routes", code: `export const routes: Routes = [
  { path: 'vessels', loadChildren: () => import('./vessels/vessels.routes') },
  { path: 'crew', loadChildren: () => import('./crew/crew.routes'),
    canMatch: [() => inject(Auth).hasRole('crewing')] },
];

// src/app/
//   core/        auth, http interceptors, layout (once per app)
//   shared/ui/   buttons, tables, pipes (no business logic)
//   vessels/     vessels.routes.ts, pages/, components/, data/vessel.store.ts
//   crew/        ...`, lang: "ts" },
      { t: "sort", id: "ng8-s1", title: "Where does it belong?", prompt: "Sort each piece.", buckets: ["shared/ui (no business logic)", "Feature folder"], short: ["shared", "feature"], items: [
        ["A generic data-table component", 0, "Used by many features, knows nothing about vessels."],
        ["VesselDetailsPage that loads a vessel", 1, "Feature-specific and smart."],
        ["A date-format pipe", 0, "Pure, generic."],
        ["CertificateExpiryBadge with company rules for \"expiring soon\"", 1, "Contains business rules: belongs to its feature."]],
        explain: "Shared code must not depend on features; features may depend on shared." },
      { t: "quiz", id: "ng8-x1", q: "When should you add a global store?", options: ["Always, from day one", "When several features share complex state and signal services get hard to follow", "Never", "Only for forms"], answer: 1, explain: "Start simple; add structure when pain appears." },
      { t: "points", items: ["Folders by feature; lazy load each.", "Smart pages, presentational components.", "Signal services first, a store when needed."] },
      { t: "task", id: "ng8-t", text: "Draw your app's top-level folders. Is any feature importing another feature's internals?" }
    ] }
  ] },
{ id: "u4", title: "Unit 4 · Test and ship", name: "Confidence", blurb: "Testing and the capstone.", badge: "Angular Lead",
  lessons: [
  { id: "ng9", title: "Testing Angular", sub: "Components, services, HTTP, E2E", minutes: 14, goal: "Write tests that catch real bugs and survive refactors.",
    blocks: [
      { t: "story", title: "Test behaviour, not implementation", text: [
        "Good tests act like a user: render the component, click, check what's on screen. They don't poke private fields. That way, refactoring internals doesn't break them.",
        "Use TestBed with <code>provideHttpClientTesting()</code> for HTTP, component harnesses or Testing Library for interaction, and a small number of E2E tests (Playwright or Cypress) for critical flows." ] },
      { t: "code", title: "A component test with mocked HTTP", code: `beforeEach(() => TestBed.configureTestingModule({
  imports: [VesselSearch],
  providers: [provideHttpClient(), provideHttpClientTesting()],
}));

it('shows results for a search', async () => {
  const fixture = TestBed.createComponent(VesselSearch);
  const http = TestBed.inject(HttpTestingController);
  fixture.componentInstance.query.set('ever');
  await fixture.whenStable();          // let debounce/effects settle (or use fakeAsync + tick)

  http.expectOne(r => r.url.includes('/api/vessels')).flush([{ id: '1', name: 'Ever Given' }]);
  await fixture.whenStable();
  expect(fixture.nativeElement.textContent).toContain('Ever Given');
  http.verify();                       // no unexpected requests
});`, lang: "ts", note: "Angular's default test runner has been moving (Karma → Jest/Vitest options). Use whatever your project's CLI version sets up; the TestBed ideas are the same." },
      { t: "sort", id: "ng9-s1", title: "Good test or brittle test?", prompt: "Sort these.", buckets: ["Good", "Brittle"], short: ["Good", "Brittle"], items: [
        ["Asserts the visible text after a click", 0, "Matches what users see."],
        ["Asserts a private method was called", 1, "Breaks on refactor without any behaviour change."],
        ["Mocks HTTP and checks the request URL and params", 0, "Verifies the contract with the API."],
        ["Uses setTimeout(…, 2000) to wait", 1, "Slow and flaky. Use whenStable or fakeAsync."],
        ["One E2E test for login → vessel list → open vessel", 0, "Covers the critical path end to end."]],
        explain: "Many fast unit/component tests, a few E2E tests." },
      { t: "quiz", id: "ng9-x1", q: "What does <code>http.verify()</code> check?", options: ["The server is up", "There are no unexpected, unhandled requests", "Response time", "Auth headers"], answer: 1, explain: "Catches accidental extra calls." },
      { t: "points", items: ["Test behaviour through the DOM.", "provideHttpClientTesting + verify().", "No real timeouts in tests; a few E2E for critical flows."] },
      { t: "task", id: "ng9-t", text: "Write (or ask Claude to draft) one behaviour-style test for a component you changed recently." }
    ] },
  { id: "ng10", title: "Capstone: fix a slow screen", sub: "Everything, together", minutes: 20, goal: "Refactor one real screen with what you learned.",
    blocks: [
      { t: "story", title: "Your refactor", text: ["Pick your team's slowest or messiest screen. Profile it, then modernise it step by step, with tests guarding each step. Measure before and after." ] },
      { t: "order", id: "ng10-o1", title: "A safe refactor order", prompt: "Put the steps in a sensible order.", steps: ["Profile with Angular DevTools and write down the numbers", "Add behaviour tests for what the screen does today", "Switch to OnPush and fix any missed updates", "Replace manual state with signals/computed; template method calls with computed or pure pipes", "Fix @for tracking; add @defer / virtual scroll for heavy parts", "Clean up subscriptions (toSignal / takeUntilDestroyed)", "Profile again and compare; open a small PR per step"], hint: "Measure, protect with tests, change, measure.", explain: "Tests first, so each change is safe; measure to prove it helped." },
      { t: "task", id: "ng10-t1", text: "Do the refactor on a real screen (in small PRs)." },
      { t: "task", id: "ng10-t2", text: "Share before/after numbers with your team." },
      { t: "quiz", id: "ng10-x1", q: "Why add tests before switching to OnPush?", options: ["Required by Angular", "OnPush can hide updates; tests reveal anything that stops refreshing", "Tests make it faster", "No reason"], answer: 1, explain: "Mutations that used to work by accident show up immediately." },
      { t: "points", items: ["Measure → test → change → measure.", "Then continue to Unit 5 (advanced), or take the Final exam tab."] }
    ] }
  ] },
{ id: "u5", title: "Unit 5 · Advanced", name: "Enterprise Angular", blurb: "SSR and hydration, accessibility, i18n, signal stores, micro-frontends, security and upgrades.", badge: "Angular Architect",
  lessons: [
  { id: "ng11", title: "SSR, hydration and loading speed", sub: "Fast first paint", minutes: 13, goal: "Know when server-side rendering helps and how hydration works.",
    blocks: [
      { t: "story", title: "Show something, then make it interactive", text: [
        "A client-only Angular app shows a blank page until the JavaScript downloads and runs. With <b>SSR</b>, the server sends ready HTML, so users see content immediately; then <b>hydration</b> attaches Angular to that HTML without rebuilding it.",
        "<b>Incremental hydration</b> with <code>@defer (hydrate on …)</code> lets parts of the page stay as plain HTML until needed. For internal dashboards behind a login, SSR helps less; for public pages and slow devices on ship connections, it can help a lot." ] },
      { t: "code", title: "Hydration and deferred hydration", code: `// app.config.ts
export const appConfig: ApplicationConfig = {
  providers: [
    provideClientHydration(withEventReplay()),   // replay clicks made before hydration finished
    provideRouter(routes),
  ],
};

// template: heavy panel stays static HTML until it's scrolled into view
@defer (hydrate on viewport) {
  <app-voyage-history [vesselId]="id()" />
}

// SSR-safe code: no window/localStorage on the server
private platformId = inject(PLATFORM_ID);
ngOnInit() { if (isPlatformBrowser(this.platformId)) this.restoreFilters(); }`, lang: "ts" },
      { t: "sort", id: "ng11-s1", title: "Does SSR help much here?", prompt: "Sort each app.", buckets: ["SSR helps a lot", "SSR helps little"], short: ["A lot", "Little"], items: [
        ["Public marketing / careers pages that must rank in search", 0, "Crawlers and first paint both benefit."],
        ["Internal admin screen used on office desktops behind login", 1, "Fast networks, no SEO; added complexity may not pay off."],
        ["Crew portal opened over slow satellite links on old laptops", 0, "Seeing content before JS finishes matters."],
        ["A highly interactive drag-and-drop planner", 1, "Users need the JS anyway before doing anything."]],
        explain: "SSR is a tool for first-load speed and SEO, not a default for every app." },
      { t: "quiz", id: "ng11-x1", q: "Why does <code>localStorage</code> in ngOnInit break SSR?", options: ["It's slow", "It doesn't exist on the server; guard browser-only code", "It's deprecated", "Hydration clears it"], answer: 1, explain: "Use isPlatformBrowser or afterNextRender for browser-only work." },
      { t: "points", items: ["SSR = fast first paint + SEO; hydration reuses the HTML.", "Incremental hydration with @defer (hydrate on …).", "Guard browser-only APIs.", "Measure LCP before and after."] },
      { t: "task", id: "ng11-t", text: "Measure your app's Largest Contentful Paint in Chrome DevTools on a throttled 'Slow 4G' profile." }
    ] },
  { id: "ng12", title: "Accessibility", sub: "Usable by everyone, keyboard first", minutes: 12, goal: "Build components that work with keyboards and screen readers.",
    blocks: [
      { t: "story", title: "Not optional anymore", text: [
        "Accessibility means people using keyboards, screen readers, zoom or high contrast can use your app. Many enterprise customers now require it (and in the EU, the European Accessibility Act applies to many digital services).",
        "Most wins are simple: real <code>&lt;button&gt;</code>s instead of clickable divs, labels on inputs, visible focus, enough contrast, and announcing changes. Angular CDK's a11y tools (FocusTrap, LiveAnnouncer, ListKeyManager) handle the hard parts." ] },
      { t: "spot", id: "ng12-sp", title: "Spot the accessibility bugs", prompt: "Click every line that breaks accessibility.", hint: "Think keyboard users and screen readers.", lines: [
        ["<div class=\"btn\" (click)=\"save()\">Save</div>", true, "Not focusable or keyboard-operable. Use <button type=\"button\">."],
        ["<label for=\"port\">Port</label> <input id=\"port\" formControlName=\"port\">", false, ""],
        ["<input placeholder=\"Search vessels\">", true, "A placeholder isn't a label. Add a visible label or aria-label."],
        ["<img src=\"flag.png\">", true, "No alt text. Use alt=\"Panama flag\" (or alt=\"\" if decorative)."],
        ["<button type=\"button\" aria-expanded=\"false\" aria-controls=\"filters\">Filters</button>", false, ""],
        [":focus { outline: none; }", true, "Removes the only cue keyboard users have. Style :focus-visible instead."]] },
      { t: "code", title: "Announce changes and trap focus", code: `private announcer = inject(LiveAnnouncer);

async save() {
  await this.api.save(this.form.getRawValue());
  this.announcer.announce('Noon report saved', 'polite');   // screen readers hear it
}

// dialog: keep keyboard focus inside while open
<div role="dialog" aria-modal="true" aria-labelledby="dlg-title" cdkTrapFocus cdkTrapFocusAutoCapture>
  <h2 id="dlg-title">Close certificate</h2> ...
</div>`, lang: "ts" },
      { t: "quiz", id: "ng12-x1", q: "Quickest test of basic accessibility?", options: ["Ask a designer", "Unplug the mouse and use the screen with Tab, Enter, Space and Esc", "Check colours only", "Run unit tests"], answer: 1, explain: "Keyboard testing finds most issues in minutes. Add axe checks to automated tests too." },
      { t: "points", items: ["Native elements first: button, label, alt.", "Visible focus; enough contrast.", "CDK a11y: LiveAnnouncer, FocusTrap, key managers.", "Test with the keyboard and an axe scan."] },
      { t: "task", id: "ng12-t", text: "Use one of your screens with only the keyboard. Write down everything you couldn't do." }
    ] },
  { id: "ng13", title: "Internationalisation", sub: "Languages, dates, numbers, time zones", minutes: 11, goal: "Prepare an app for multiple languages and formats.",
    blocks: [
      { t: "story", title: "Crews from everywhere", text: [
        "Shipping is global: users may need other languages, and everyone needs correct dates, numbers and time zones. A vessel in Singapore and an office in Mumbai see the same ETA very differently.",
        "Angular's built-in i18n marks text in templates and builds one bundle per language. Runtime libraries (Transloco, ngx-translate) switch language without reloading. Either way: never concatenate translated strings, and store times in UTC." ] },
      { t: "code", title: "Marking text and formatting values", code: `<!-- built-in i18n -->
<h1 i18n="@@vesselListTitle">Vessels</h1>
<p i18n>{count, plural, =0 {No vessels} =1 {1 vessel} other {{{count}} vessels}}</p>

<!-- formatting with the active locale -->
{{ report.reportedAt | date:'medium':'UTC' }}
{{ fuel | number:'1.1-1' }} MT

// store and send times as ISO-8601 UTC; convert only for display
eta: '2026-12-04T06:30:00Z'`, lang: "html" },
      { t: "sort", id: "ng13-s1", title: "i18n-safe or not?", prompt: "Sort these.", buckets: ["Safe", "Breaks in other languages"], short: ["Safe", "Breaks"], items: [
        ["<code>'Vessel ' + name + ' arrived at ' + port</code>", 1, "Word order differs across languages. Use one message with placeholders."],
        ["ICU plural messages", 0, "Languages have different plural rules."],
        ["Dates formatted with the date pipe and locale", 0, "Correct order and month names."],
        ["Storing local times without a zone", 1, "Ambiguous across time zones and DST."],
        ["Fixed-width buttons sized for English text", 1, "German text can be ~30% longer."]],
        explain: "Design for longer text and different grammar." },
      { t: "quiz", id: "ng13-x1", q: "How should an ETA be stored?", options: ["Local time string", "UTC (ISO-8601), converted for display", "Unix seconds in the user's zone", "As text"], answer: 1, explain: "One unambiguous value; display is a separate concern." },
      { t: "points", items: ["Mark text; one message per sentence, with placeholders.", "ICU plurals.", "Locale-aware pipes; UTC storage.", "Leave room for longer text."] },
      { t: "task", id: "ng13-t", text: "Search your templates for string concatenation in user-facing text." }
    ] },
  { id: "ng14", title: "Signal stores and complex state", sub: "NgRx SignalStore patterns", minutes: 13, goal: "Structure feature state with a signal store when services get messy.",
    blocks: [
      { t: "story", title: "When a service grows up", text: [
        "A signal service works well until it has ten signals, five methods that update several of them, loading flags, and caching. A <b>signal store</b> (NgRx SignalStore) gives that a standard shape: state, computed values, methods, and lifecycle hooks, plus reusable features like entity collections.",
        "Keep the store per feature, keep components dumb, and keep side effects (HTTP) inside store methods." ] },
      { t: "code", title: "A feature store", code: `export const VesselStore = signalStore(
  withState({ vessels: [] as Vessel[], flag: null as string | null, loading: false }),
  withComputed(({ vessels, flag }) => ({
    visible: computed(() => vessels().filter(v => !flag() || v.flag === flag())),
  })),
  withMethods((store, api = inject(VesselApi)) => ({
    setFlag(flag: string | null) { patchState(store, { flag }); },
    async load() {
      patchState(store, { loading: true });
      try { patchState(store, { vessels: await firstValueFrom(api.list()) }); }
      finally { patchState(store, { loading: false }); }
    },
  })),
  withHooks({ onInit: (store) => store.load() }),
);

@Component({ providers: [VesselStore], ... })      // scoped to the feature page
export class VesselsPage { store = inject(VesselStore); }`, lang: "ts" },
      { t: "match", id: "ng14-m1", title: "Store piece → job", prompt: "Match each.", pairs: [["withState", "The raw data"], ["withComputed", "Derived values like the filtered list"], ["withMethods", "Actions that change state or call APIs"], ["withHooks", "Run code on create/destroy, e.g. initial load"], ["patchState", "Immutable update of part of the state"]], explain: "Same signal ideas, with a consistent structure." },
      { t: "quiz", id: "ng14-x1", q: "Where should the HTTP call for loading vessels live?", options: ["In the template", "In a store method (or a service the store calls)", "In a pipe", "In the dumb component"], answer: 1, explain: "Components display and emit; the store handles effects." },
      { t: "points", items: ["Signal services first; a signal store when state gets complex.", "State, computed, methods, hooks.", "Scope stores to features."] },
      { t: "task", id: "ng14-t", text: "Find your most complicated state service and sketch it as a signal store." }
    ] },
  { id: "ng15", title: "Large apps: libraries, boundaries, micro-frontends", sub: "Scaling the codebase and the team", minutes: 13, goal: "Keep a big Angular codebase healthy across several teams.",
    blocks: [
      { t: "story", title: "Walls with doors", text: [
        "As the app grows, enforce boundaries: features can't reach into each other's internals, only through public APIs. Tools like <b>Nx</b> add lint rules that fail the build when a boundary is crossed, plus \"affected\" builds that test only what changed.",
        "<b>Micro-frontends</b> (e.g. Module Federation / Native Federation) let separate teams deploy parts of the UI independently. They add real complexity (shared versions, routing, styling), so use them for organisational reasons, not because they're fashionable." ] },
      { t: "scenario", id: "ng15-c1", title: "Should we go micro-frontends?", prompt: "Your team of 6 owns one Angular app. Builds take 4 minutes. Someone proposes splitting it into 5 micro-frontends. Your view?", choices: [
        ["Yes, it's the modern way", false, "You'd add deployment and version complexity without a team-scaling problem to solve."],
        ["Not now: enforce feature boundaries and lazy loading in the monorepo; revisit if several teams need independent releases", true, "Micro-frontends solve team independence problems. One team rarely has that problem."],
        ["Rewrite in React", false, "Doesn't address anything."]] },
      { t: "code", title: "Boundaries as lint rules (Nx)", code: `// project tags
// libs/vessels/feature  -> tags: ["scope:vessels", "type:feature"]
// libs/shared/ui        -> tags: ["scope:shared", "type:ui"]

"@nx/enforce-module-boundaries": ["error", { depConstraints: [
  { sourceTag: "type:feature", onlyDependOnLibsWithTags: ["type:ui", "type:data", "type:util"] },
  { sourceTag: "type:ui",      onlyDependOnLibsWithTags: ["type:ui", "type:util"] },
  { sourceTag: "scope:vessels", onlyDependOnLibsWithTags: ["scope:vessels", "scope:shared"] },
]}]`, lang: "js" },
      { t: "quiz", id: "ng15-x1", q: "Main reason to adopt micro-frontends?", options: ["Smaller bundles", "Several teams need to build and release UI parts independently", "It's required for SSR", "Better SEO"], answer: 1, explain: "An organisational solution with technical costs." },
      { t: "points", items: ["Enforce boundaries with lint rules.", "Affected builds for speed.", "Micro-frontends only for real multi-team independence needs."] },
      { t: "task", id: "ng15-t", text: "Find one import where a feature reaches into another feature's internals." }
    ] },
  { id: "ng16", title: "Security and upgrades", sub: "XSS, CSP, dependencies, ng update", minutes: 12, goal: "Keep an Angular app secure and up to date.",
    blocks: [
      { t: "story", title: "Angular protects you, until you opt out", text: [
        "Angular escapes values in templates by default, which blocks most XSS. The danger is opting out: <code>bypassSecurityTrustHtml</code>, <code>[innerHTML]</code> with untrusted content, or direct DOM manipulation.",
        "Staying current matters too: each major version brings security fixes, performance and new APIs. Angular releases a major roughly every six months, with <code>ng update</code> migrations. Small regular upgrades are far cheaper than one giant jump." ] },
      { t: "sort", id: "ng16-s1", title: "Safe or risky?", prompt: "Sort these.", buckets: ["Safe", "Risky"], short: ["Safe", "Risky"], items: [
        ["<code>{{ comment.text }}</code>", 0, "Escaped automatically."],
        ["<code>bypassSecurityTrustHtml(userComment)</code>", 1, "Turns off sanitising for attacker-controlled data."],
        ["<code>[innerHTML]=\"markdownToHtml(note)\"</code> after sanitising with DOMPurify", 0, "Sanitised first; Angular sanitises innerHTML too."],
        ["A strict Content-Security-Policy with nonces", 0, "Limits damage if XSS slips through."],
        ["Skipping two major Angular versions \"until we have time\"", 1, "Upgrades pile up and get harder; you miss fixes."],
        ["Storing access tokens in localStorage", 1, "Readable by any XSS. Prefer memory or httpOnly cookies via a backend."]],
        explain: "Don't bypass the defaults; keep dependencies current." },
      { t: "code", title: "Upgrade one major at a time", code: `ng update                               # shows what can be updated
ng update @angular/core@20 @angular/cli@20  # one major at a time
# run tests, fix, commit, then the next major
npm audit --audit-level=high`, lang: "bash", note: "Check angular.dev/update-guide for steps between your versions. Version numbers here are examples." },
      { t: "quiz", id: "ng16-x1", q: "Best upgrade strategy for an app three majors behind?", options: ["Jump straight to latest", "One major at a time with ng update, tests between each", "Never upgrade", "Rewrite"], answer: 1, explain: "Migrations are designed to run step by step." },
      { t: "points", items: ["Never bypass sanitising for user data.", "CSP as a safety net.", "Upgrade one major at a time, regularly."] },
      { t: "task", id: "ng16-t", text: "Search for bypassSecurityTrust and innerHTML in your app and check each use." }
    ] }
  ] }
  ]
};

COURSE.exam = { title: "Angular in Depth final exam", pass: 80, questions: [
  { topic: "Components", q: "Why track by id in @for?", options: ["Sorting", "Reuse DOM for the same items instead of recreating them", "Required for SSR", "Styling"], answer: 1, explain: "Stable identity = minimal DOM work." },
  { topic: "Components", q: "Modern replacement for @Input()?", options: ["@Prop()", "input() / input.required()", "signal()", "@Inject()"], answer: 1, explain: "Signal-based inputs." },
  { topic: "Signals", q: "Derived state like a filtered list should be…", options: ["An effect that sets a signal", "A computed", "A method called in the template", "A BehaviorSubject"], answer: 1, explain: "Lazy and memoized." },
  { topic: "Signals", q: "<code>this.items().push(x)</code> on a signal array…", options: ["Updates the UI", "Doesn't notify: use update(list => [...list, x])", "Throws", "Is preferred"], answer: 1, explain: "Signals need new values." },
  { topic: "Signals", q: "Good use of effect()?", options: ["Copy a signal into another", "Sync to localStorage or a non-Angular library", "Compute a total", "Filter data"], answer: 1, explain: "Effects leave the signal world." },
  { topic: "DI", q: "Per-screen state that must reset when the screen is left belongs…", options: ["providedIn: 'root'", "In the component's providers", "In a global variable", "In localStorage"], answer: 1, explain: "Scoped to the component's lifetime." },
  { topic: "DI", q: "InjectionToken is for…", options: ["JWTs", "Non-class dependencies like config", "Routing", "Animations"], answer: 1, explain: "Typed keys for values." },
  { topic: "RxJS", q: "Search-as-you-type should use…", options: ["mergeMap", "switchMap", "concatMap", "exhaustMap"], answer: 1, explain: "Cancel stale requests." },
  { topic: "RxJS", q: "Prevent double-submit of a Save button?", options: ["switchMap", "exhaustMap", "mergeMap", "concatMap"], answer: 1, explain: "Ignore clicks while saving." },
  { topic: "RxJS", q: "Ordered offline saves?", options: ["mergeMap", "concatMap", "switchMap", "exhaustMap"], answer: 1, explain: "Queue in order." },
  { topic: "RxJS", q: "Where should catchError go in a search stream?", options: ["After switchMap", "Inside switchMap on the inner request", "Nowhere", "Before debounce"], answer: 1, explain: "Keeps the outer stream alive." },
  { topic: "RxJS", q: "Cleanest way to auto-unsubscribe a manual subscribe in a component?", options: ["Never subscribe", "takeUntilDestroyed()", "setTimeout", "ngOnInit"], answer: 1, explain: "Tied to the component's DestroyRef." },
  { topic: "Bridge", q: "toSignal(obs$) does what?", options: ["Retries", "Subscribes/unsubscribes and exposes the latest value as a signal", "Caches to disk", "Debounces"], answer: 1, explain: "No manual subscription." },
  { topic: "Change detection", q: "An OnPush child receives an array that the parent mutates in place. Result?", options: ["Child updates", "Child doesn't update", "Error", "Full reload"], answer: 1, explain: "Same reference." },
  { topic: "Performance", q: "A method call in a template over 2,000 rows…", options: ["Is free", "Runs on every check: use computed or a pure pipe", "Is cached automatically", "Runs once"], answer: 1, explain: "Hot templates must be cheap." },
  { topic: "Performance", q: "Heavy chart below the fold?", options: ["Load it eagerly", "@defer (on viewport)", "Put it in an iframe", "Use setTimeout"], answer: 1, explain: "Loads code and renders only when needed." },
  { topic: "Forms", q: "\"ETD after ETA\" validation belongs…", options: ["On one field", "On the form group (and on the server)", "In CSS", "Nowhere"], answer: 1, explain: "Cross-field rule." },
  { topic: "Architecture", q: "Best top-level folder structure?", options: ["By file type", "By feature, lazy loaded", "One folder", "By developer"], answer: 1, explain: "Features stay independent." },
  { topic: "Testing", q: "What makes a test brittle?", options: ["Checking visible text", "Asserting private method calls", "Mocking HTTP", "Using TestBed"], answer: 1, explain: "Breaks on refactor." },
  { topic: "Testing", q: "What does HttpTestingController.verify() catch?", options: ["Slow responses", "Unexpected outstanding requests", "Bad CSS", "Memory leaks"], answer: 1, explain: "No surprise calls." },
  { topic: "SSR", q: "Why guard localStorage with isPlatformBrowser in an SSR app?", options: ["Speed", "It doesn't exist on the server", "Security", "Hydration deletes it"], answer: 1, explain: "Browser-only APIs must be guarded." },
  { topic: "A11y", q: "A clickable <div> used as a button is a problem because…", options: ["It's ugly", "Keyboard and screen-reader users can't use it properly", "It's slower", "Angular forbids it"], answer: 1, explain: "Use a real button." },
  { topic: "i18n", q: "Why not build sentences by concatenating translated words?", options: ["Slower", "Word order and grammar differ across languages", "Bigger bundles", "Angular can't"], answer: 1, explain: "One message with placeholders." },
  { topic: "Architecture", q: "A single team of 6 with one app should usually…", options: ["Split into micro-frontends", "Enforce feature boundaries in one codebase", "Rewrite in another framework", "Use iframes"], answer: 1, explain: "Micro-frontends solve multi-team problems." },
  { topic: "Security", q: "bypassSecurityTrustHtml on user comments…", options: ["Is safe", "Opens an XSS hole", "Improves speed", "Is required for markdown"], answer: 1, explain: "Never bypass sanitising for untrusted data." }
] };
