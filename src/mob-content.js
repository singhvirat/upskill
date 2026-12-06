/* ================= Android + iOS Advanced: course content ================= */
const COURSE = {
  key: "mob-course",
  title: "Android + iOS Advanced",
  tagline: "Concurrency, offline-first, performance and testing on both platforms",
  accent: ["#2457c5", "#e1eafb", "#7ea3ee", "#14213d"],
  head: '<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>Android + iOS Advanced</title>',
  heroEyebrow: "Senior mobile",
  heroTitle: "Apps that work at sea",
  heroText: "16 lessons comparing Kotlin and Swift side by side: coroutines, Flow, Swift concurrency, offline storage, background sync, performance, testing, architecture and releases. Built around a vessel app with weak connectivity.",
  cheers: ["Works offline, works everywhere.", "No more main-thread jank.", "Both platforms, one mental model.", "Structured concurrency: no leaks."],
  levels: [{ name: "App Builder", xp: 0 }, { name: "Async Apprentice", xp: 120 }, { name: "Flow Navigator", xp: 280 }, { name: "Offline Engineer", xp: 450 }, { name: "Performance Pro", xp: 650 }, { name: "Mobile Lead", xp: 850 }],
  shuffleQuizzes: true,
  widgets: {},
  acts: {},
  units: [
{ id: "u1", title: "Unit 1 · Concurrency", name: "Async on both platforms", blurb: "Kotlin coroutines, Flow, Swift concurrency.", badge: "Async Master",
  lessons: [
  { id: "mob1", title: "Kotlin coroutines done right", sub: "Scopes, dispatchers, cancellation", minutes: 14, goal: "Write coroutines that never leak and never block the main thread.",
    blocks: [
      { t: "story", title: "Structured concurrency", text: [
        "Every coroutine lives inside a <b>scope</b>. When the scope ends (a ViewModel is cleared, a screen closes), all its coroutines are cancelled. That's <b>structured concurrency</b>: no orphaned work, no leaks.",
        "Use <code>viewModelScope</code> and <code>lifecycleScope</code>. Avoid <code>GlobalScope</code>. Switch to <code>Dispatchers.IO</code> for blocking I/O and <code>Default</code> for CPU work, ideally inside the repository so callers don't need to care." ] },
      { t: "code", title: "A ViewModel loading in parallel", code: `class VesselViewModel(private val repo: VesselRepository) : ViewModel() {
    private val _state = MutableStateFlow<UiState>(UiState.Loading)
    val state: StateFlow<UiState> = _state.asStateFlow()

    fun load(id: String) = viewModelScope.launch {
        try {
            val (vessel, certs) = coroutineScope {
                val v = async { repo.vessel(id) }
                val c = async { repo.certificates(id) }
                v.await() to c.await()            // parallel; if one fails, the other is cancelled
            }
            _state.value = UiState.Ready(vessel, certs)
        } catch (e: CancellationException) {
            throw e                                // never swallow cancellation
        } catch (e: Exception) {
            _state.value = UiState.Error(e.message)
        }
    }
}

class VesselRepository(private val dao: VesselDao, private val io: CoroutineDispatcher = Dispatchers.IO) {
    suspend fun vessel(id: String) = withContext(io) { dao.byId(id) }   // main-safe
}`, lang: "kotlin" },
      { t: "spot", id: "mob1-sp", title: "Spot the coroutine bugs", prompt: "Click every problem line.", hint: "Scopes, threads, and cancellation.", lines: [
        ["GlobalScope.launch { repo.sync() }", true, "Not tied to any lifecycle: leaks and can't be cancelled. Use an injected app scope or WorkManager."],
        ["viewModelScope.launch { _state.value = repo.load() }", false, ""],
        ["runBlocking { api.fetchVessels() }   // in onCreate", true, "Blocks the main thread until the network returns: ANR risk."],
        ["catch (e: Exception) { log(e) }   // around a suspend call, no rethrow", true, "Catches CancellationException too, so cancelled work keeps running. Rethrow it."],
        ["withContext(Dispatchers.IO) { file.readText() }", false, ""],
        ["Thread.sleep(500)   // inside a coroutine", true, "Blocks the thread. Use delay(500)."]] },
      { t: "quiz", id: "mob1-x1", q: "In <code>coroutineScope { async{A}; async{B} }</code>, A throws. What happens to B?", options: ["Keeps running", "It's cancelled and the error propagates", "It retries", "Nothing"], answer: 1, explain: "Structured concurrency: a failing child cancels its siblings. Use supervisorScope if they should be independent." },
      { t: "points", items: ["Always a lifecycle-bound scope; never GlobalScope.", "Repos are main-safe with withContext.", "Rethrow CancellationException.", "delay, not Thread.sleep."] },
      { t: "task", id: "mob1-t", text: "Search your Android code for GlobalScope, runBlocking and catch (e: Exception) around suspend calls." }
    ] },
  { id: "mob2", title: "Kotlin Flow", sub: "Cold, hot, StateFlow, operators", minutes: 14, goal: "Model streams of data and collect them safely in the UI.",
    blocks: [
      { t: "story", title: "Taps and pipes", text: [
        "A <b>cold Flow</b> is a recipe: it does nothing until someone collects, and each collector gets its own run (like a Room query). A <b>StateFlow</b> is hot: it always holds a current value, which is perfect for UI state. <b>SharedFlow</b> broadcasts events.",
        "Collect in the UI with lifecycle awareness (<code>collectAsStateWithLifecycle</code> in Compose, <code>repeatOnLifecycle</code> in views), so you stop collecting when the app is in the background." ] },
      { t: "code", title: "Search + offline data as UI state", code: `val query = MutableStateFlow("")

val uiState: StateFlow<SearchUi> = query
    .debounce(300)
    .distinctUntilChanged()
    .flatMapLatest { q -> repo.searchVessels(q) }      // cancels the previous search
    .map { SearchUi.Results(it) }
    .catch { emit(SearchUi.Error(it.message)) }
    .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), SearchUi.Loading)

// Compose
val state by viewModel.uiState.collectAsStateWithLifecycle()`, lang: "kotlin", note: "WhileSubscribed(5000) keeps the upstream alive through a rotation but stops it 5 s after the UI goes away." },
      { t: "match", id: "mob2-m1", title: "Pick the tool", prompt: "Match each need.", pairs: [["Current screen state the UI always needs", "StateFlow"], ["Room query that emits when the table changes", "Cold Flow from the DAO"], ["Only the latest search matters", "flatMapLatest"], ["Combine filters + data into one state", "combine"], ["Stop collecting in the background", "collectAsStateWithLifecycle / repeatOnLifecycle"]], explain: "Flow mirrors RxJS: flatMapLatest ≈ switchMap." },
      { t: "quiz", id: "mob2-x1", q: "Why use <code>stateIn</code> on a ViewModel flow?", options: ["Makes it cold", "Shares one upstream across collectors and keeps the latest value for new ones (e.g. after rotation)", "Encrypts it", "Runs on IO"], answer: 1, explain: "One query, many observers, instant last value." },
      { t: "points", items: ["Cold Flow = recipe; StateFlow = current state; SharedFlow = events.", "flatMapLatest for latest-wins.", "stateIn(WhileSubscribed) in ViewModels.", "Lifecycle-aware collection in UI."] },
      { t: "task", id: "mob2-t", text: "Find a LiveData or callback-based screen and sketch it as a StateFlow." }
    ] },
  { id: "mob3", title: "Swift concurrency", sub: "async/await, Task, actors, MainActor, Sendable", minutes: 15, goal: "Use Swift's structured concurrency and data-race safety.",
    blocks: [
      { t: "story", title: "Same ideas, Swift spelling", text: [
        "Swift has the same model as Kotlin: <code>async</code> functions, structured child tasks (<code>async let</code>, task groups), and automatic cancellation through the task tree. SwiftUI's <code>.task</code> modifier is like <code>lifecycleScope</code>: it cancels when the view disappears.",
        "Swift adds compile-time data-race safety: <b>actors</b> protect mutable state, <code>@MainActor</code> marks UI code, and <code>Sendable</code> marks types safe to share between tasks. Swift 6 language mode turns many of these checks into errors." ] },
      { t: "table", title: "Kotlin ↔ Swift", head: ["Kotlin", "Swift", "Idea"], rows: [
        ["<code>suspend fun</code>", "<code>func … async</code>", "Can pause without blocking"],
        ["<code>viewModelScope.launch</code>", "<code>Task { }</code> / <code>.task { }</code>", "Start work tied to an owner"],
        ["<code>async/await</code> in coroutineScope", "<code>async let</code> / <code>withThrowingTaskGroup</code>", "Parallel children"],
        ["<code>Dispatchers.Main</code>", "<code>@MainActor</code>", "UI thread"],
        ["<code>Mutex</code> / confined state", "<code>actor</code>", "Safe mutable state"],
        ["<code>Flow</code>", "<code>AsyncSequence</code> / <code>AsyncStream</code>", "Values over time"]] },
      { t: "code", title: "A view model and an actor cache", code: `actor ImageCache {
    private var store: [URL: Data] = [:]
    func data(for url: URL) async throws -> Data {
        if let d = store[url] { return d }
        let (d, _) = try await URLSession.shared.data(from: url)
        store[url] = d                     // actor: no data race
        return d
    }
}

@MainActor @Observable
final class VesselModel {
    var vessel: Vessel?
    var certificates: [Certificate] = []
    var error: String?

    func load(id: String, api: FleetAPI) async {
        do {
            async let v = api.vessel(id)
            async let c = api.certificates(id)
            (vessel, certificates) = try await (v, c)       // parallel
        } catch is CancellationError {
            // view went away: do nothing
        } catch { self.error = error.localizedDescription }
    }
}
// SwiftUI: .task(id: vesselId) { await model.load(id: vesselId, api: api) }`, lang: "swift" },
      { t: "quiz", id: "mob3-x1", q: "Why is <code>.task(id:)</code> better than <code>onAppear { Task { … } }</code>?", options: ["Shorter", "It cancels automatically when the view disappears or the id changes", "Runs faster", "Required for iOS 13"], answer: 1, explain: "An unstructured Task in onAppear keeps running after the view is gone." },
      { t: "quiz", id: "mob3-x2", q: "What does an actor guarantee?", options: ["Runs on the main thread", "Only one task touches its mutable state at a time", "Faster networking", "Persistence"], answer: 1, explain: "Data-race safety for shared mutable state." },
      { t: "points", items: ["Same model as coroutines: structured tasks, cancellation.", "@MainActor for UI state; actors for shared mutable state.", ".task for view-bound work.", "Enable strict concurrency checking step by step."] },
      { t: "task", id: "mob3-t", text: "Turn on strict concurrency checking (or Swift 6 mode) for one module and count the warnings." }
    ] }
  ] },
{ id: "u2", title: "Unit 2 · Offline first", name: "Works at sea", blurb: "Local storage and background sync.", badge: "Offline Engineer",
  lessons: [
  { id: "mob4", title: "Offline storage", sub: "Room, SwiftData/Core Data, single source of truth", minutes: 14, goal: "Make the local database the source of truth for the UI.",
    blocks: [
      { t: "story", title: "The ship has no Wi-Fi", text: [
        "On a vessel, connectivity is slow, expensive and sometimes absent. An <b>offline-first</b> app reads from its <b>local database</b>, always. The network only updates that database in the background.",
        "The UI observes the database (Room Flow, SwiftData/Core Data fetches), so when sync writes new data, the screen updates on its own. User edits are written locally first, then queued for upload." ] },
      { t: "code", title: "Single source of truth (Android)", code: `@Dao interface ReportDao {
    @Query("SELECT * FROM noon_report WHERE vesselId = :id ORDER BY reportedAt DESC")
    fun observe(id: String): Flow<List<NoonReportEntity>>
    @Upsert suspend fun upsert(r: NoonReportEntity)
}

class ReportRepository(private val dao: ReportDao, private val outbox: OutboxDao) {
    fun reports(id: String) = dao.observe(id)               // UI only ever reads this

    suspend fun submit(r: NoonReport) {
        val entity = r.toEntity(syncState = SyncState.PENDING, localId = UUID.randomUUID().toString())
        dao.upsert(entity)                                   // visible immediately, offline
        outbox.enqueue(OutboxItem(entity.localId, "noon_report"))
    }
}`, lang: "kotlin", note: "Same pattern on iOS: SwiftData @Query or a Core Data fetched results controller observes local data; the network only writes into the store." },
      { t: "sort", id: "mob4-s1", title: "Offline-first or not?", prompt: "Sort these designs.", buckets: ["Offline-first", "Breaks offline"], short: ["Offline", "Breaks"], items: [
        ["Screen calls the API and shows a spinner until it answers", 1, "No network, no screen."],
        ["Screen observes Room; a sync job refreshes Room", 0, "Always shows the last known data."],
        ["Form submits directly to the API and shows an error offline", 1, "The crew loses their work."],
        ["Edit saved locally with a 'pending' badge, uploaded later", 0, "User keeps working; status is visible."],
        ["Client-generated UUIDs for new records", 0, "Records have stable ids before the server sees them."],
        ["Server-generated auto-increment ids needed before saving locally", 1, "Can't create anything offline."]],
        explain: "Local DB first, network second." },
      { t: "quiz", id: "mob4-x1", q: "Why generate ids on the device (UUIDs)?", options: ["Shorter ids", "Records can be created and referenced offline, and retries don't create duplicates", "Required by Room", "Better sorting"], answer: 1, explain: "The id doubles as an idempotency key." },
      { t: "points", items: ["The local DB is the UI's single source of truth.", "Write locally first, then sync.", "Client-generated UUIDs.", "Show sync status to users."] },
      { t: "task", id: "mob4-t", text: "Turn on airplane mode and use your app for 5 minutes. Note every screen that breaks." }
    ] },
  { id: "mob5", title: "Background sync and conflicts", sub: "WorkManager, BGTaskScheduler, outbox, conflicts", minutes: 14, goal: "Sync reliably when the OS allows, and resolve conflicts on purpose.",
    blocks: [
      { t: "story", title: "The OS decides when you run", text: [
        "Phones save battery by limiting background work. On Android, <b>WorkManager</b> runs work reliably with constraints (network connected, battery not low) and retries with backoff. On iOS, <b>BGTaskScheduler</b> asks the system for time, but iOS decides when, so also sync when the app opens and on pull-to-refresh.",
        "When two people edit the same record offline you get a <b>conflict</b>. Decide the rule per entity: last-write-wins, field-level merge, or show both to the user." ] },
      { t: "code", title: "Outbox upload with WorkManager", code: `class SyncWorker(ctx: Context, params: WorkerParameters, private val sync: SyncService)
    : CoroutineWorker(ctx, params) {
    override suspend fun doWork(): Result = try {
        sync.pushOutbox()      // PUT each pending item with its UUID: idempotent on the server
        sync.pullChanges(since = sync.lastCursor())
        Result.success()
    } catch (e: IOException) { Result.retry() }
}

val request = PeriodicWorkRequestBuilder<SyncWorker>(30, TimeUnit.MINUTES)
    .setConstraints(Constraints(requiredNetworkType = NetworkType.CONNECTED))
    .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 1, TimeUnit.MINUTES)
    .build()
WorkManager.getInstance(ctx).enqueueUniquePeriodicWork("sync", ExistingPeriodicWorkPolicy.KEEP, request)`, lang: "kotlin" },
      { t: "match", id: "mob5-m1", title: "Conflict rule → when it fits", prompt: "Match each strategy to a good use.", pairs: [["Last write wins (server timestamp)", "A vessel's current position"], ["Field-level merge", "Crew profile: one person edits phone, another edits address"], ["Append-only (no conflicts)", "Noon reports and log entries"], ["Ask the user", "Two officers edited the same inspection finding text"]], explain: "Choose per entity; append-only designs avoid most conflicts." },
      { t: "quiz", id: "mob5-x1", q: "Why sync by \"changes since cursor\" instead of downloading everything?", options: ["Simpler server", "Far less data over expensive satellite links, and faster syncs", "Required by WorkManager", "Better security"], answer: 1, explain: "Delta sync matters a lot at sea." },
      { t: "points", items: ["WorkManager with constraints and backoff; BGTaskScheduler + sync on open for iOS.", "Outbox of pending writes, idempotent uploads by UUID.", "Delta sync with a cursor.", "A conflict rule per entity."] },
      { t: "task", id: "mob5-t", text: "List your app's entities and write the conflict rule for each." }
    ] }
  ] },
{ id: "u3", title: "Unit 3 · Quality", name: "Fast, tested, well structured", blurb: "Performance, testing, architecture.", badge: "Performance Pro",
  lessons: [
  { id: "mob6", title: "Performance", sub: "Startup, jank, memory, battery", minutes: 14, goal: "Find and fix what makes an app feel slow.",
    blocks: [
      { t: "story", title: "16 milliseconds", text: [
        "At 60 fps each frame has about 16 ms. Any main-thread work longer than that drops frames (jank). The usual suspects: disk or network on the main thread, heavy layouts, decoding big images, and too much recomposition or view updating.",
        "Measure with the right tools: Android Studio Profiler, Macrobenchmark, Baseline Profiles and Compose recomposition counts; on iOS, Instruments (Time Profiler, Allocations, Leaks, Hangs) and MetricKit for real-user data." ] },
      { t: "sort", id: "mob6-s1", title: "Helps or hurts?", prompt: "Sort these.", buckets: ["Helps", "Hurts"], short: ["Helps", "Hurts"], items: [
        ["Decoding full-resolution photos into a list of thumbnails", 1, "Huge memory and CPU. Downsample (Coil/Glide, or ImageIO thumbnails)."],
        ["Baseline Profiles for the startup path (Android)", 0, "Precompiles hot code: faster startup."],
        ["Reading SharedPreferences/UserDefaults with large blobs at startup", 1, "Main-thread I/O on launch. Use DataStore / files off-main."],
        ["Stable keys in LazyColumn / ForEach with id", 0, "Avoids rebuilding rows."],
        ["Passing unstable lambdas/objects that cause recomposition of a whole list", 1, "Compose re-runs more than needed."],
        ["Lazy-initialising SDKs that aren't needed for the first screen", 0, "Faster cold start."],
        ["A closure capturing self strongly in a long-lived callback (iOS)", 1, "Retain cycle: memory leak."]],
        explain: "Startup, smooth scrolling and memory are where users feel it." },
      { t: "code", title: "Measure, don't guess", code: `// Android: macrobenchmark for cold start
@Test fun coldStart() = benchmarkRule.measureRepeated(
    packageName = "com.fleetops.fleet",
    metrics = listOf(StartupTimingMetric()),
    iterations = 10,
    startupMode = StartupMode.COLD,
) { pressHome(); startActivityAndWait() }

// iOS: signposts show up in Instruments
let log = OSLog(subsystem: "com.fleetops.fleet", category: .pointsOfInterest)
os_signpost(.begin, log: log, name: "LoadVesselList")
// ...work...
os_signpost(.end, log: log, name: "LoadVesselList")`, lang: "kotlin" },
      { t: "quiz", id: "mob6-x1", q: "What's the best source for how the app performs for real crews on real devices?", options: ["The emulator", "Field data: Android vitals / Play Console and MetricKit / Xcode Organizer", "Your own phone", "Unit tests"], answer: 1, explain: "Real devices at sea are older and slower than yours." },
      { t: "points", items: ["Nothing slow on the main thread.", "Downsample images; stable list keys.", "Baseline Profiles + lazy SDK init for startup.", "Measure with profilers, benchmarks and field data."] },
      { t: "task", id: "mob6-t", text: "Check Android vitals and Xcode Organizer for your app's ANRs, hangs and slow starts." }
    ] },
  { id: "mob7", title: "Testing mobile apps", sub: "Unit, UI, fakes, coroutine/async tests", minutes: 13, goal: "Test ViewModels and async code deterministically.",
    blocks: [
      { t: "story", title: "Fast tests where the logic is", text: [
        "Put logic in ViewModels and repositories, not Activities or Views, and you can unit-test it in milliseconds. Replace real networks and databases with <b>fakes</b> (simple in-memory implementations).",
        "Async code needs deterministic tests: <code>runTest</code> with a test dispatcher on Android (virtual time, so delays are instant), and <code>async</code> tests in XCTest or Swift Testing on iOS. Add a few UI tests (Compose testing, XCUITest) for critical flows." ] },
      { t: "code", title: "Android: ViewModel test with Turbine", code: `@Test fun search_showsResults() = runTest {
    val repo = FakeVesselRepository(listOf(Vessel("1", "Ever Given")))
    val vm = SearchViewModel(repo)

    vm.uiState.test {                         // Turbine
        assertEquals(SearchUi.Loading, awaitItem())
        vm.query.value = "ever"
        advanceTimeBy(301)                    // skip the debounce instantly
        assertEquals(SearchUi.Results(listOf(Vessel("1", "Ever Given"))), awaitItem())
    }
}`, lang: "kotlin", note: "Inject dispatchers (and set Dispatchers.Main to a test dispatcher) so tests control time." },
      { t: "code", title: "iOS: Swift Testing", code: `@Test @MainActor
func loadsVesselAndCertificates() async throws {
    let api = FakeFleetAPI(vessel: .sample, certificates: [.sample])
    let model = VesselModel()
    await model.load(id: "1", api: api)
    #expect(model.vessel?.name == "Ever Given")
    #expect(model.certificates.count == 1)
}`, lang: "swift" },
      { t: "quiz", id: "mob7-x1", q: "Why use fakes rather than the real API in unit tests?", options: ["Fakes are required", "Fast, deterministic, and they work offline in CI", "They test the server", "Mocks are deprecated"], answer: 1, explain: "Test your logic, not the network." },
      { t: "points", items: ["Logic in ViewModels/repos → unit-testable.", "Fakes for network and DB.", "Virtual time (runTest) and async tests.", "A few UI tests for critical flows."] },
      { t: "task", id: "mob7-t", text: "Write one ViewModel test on each platform for a screen you own." }
    ] },
  { id: "mob8", title: "Architecture across both apps", sub: "UDF, modules, sharing logic", minutes: 13, goal: "Keep Android and iOS consistent and maintainable.",
    blocks: [
      { t: "story", title: "Same shape on both platforms", text: [
        "Use <b>unidirectional data flow</b> on both: the UI sends events to a ViewModel, the ViewModel exposes one state object, the UI renders it. Same layers on both apps (UI → ViewModel → Repository → data sources) makes cross-platform reviews and bug fixes much easier.",
        "Split big apps into <b>feature modules</b> (Gradle modules, Swift packages) for faster builds and clear boundaries. If both apps duplicate lots of business logic, <b>Kotlin Multiplatform</b> can share the data and domain layers while keeping native UIs. Evaluate it on one module first." ] },
      { t: "code", title: "One state, one event entry point", code: `data class InspectionUi(
    val items: List<Finding> = emptyList(),
    val saving: Boolean = false,
    val error: String? = null,
)
sealed interface InspectionEvent {
    data class Toggle(val id: String) : InspectionEvent
    data object Save : InspectionEvent
}
class InspectionViewModel(...) : ViewModel() {
    val state: StateFlow<InspectionUi> = ...
    fun onEvent(e: InspectionEvent) { when (e) { ... } }
}
// Swift: struct InspectionUI + enum InspectionEvent + @Observable model.send(_:)`, lang: "kotlin" },
      { t: "match", id: "mob8-m1", title: "Which layer?", prompt: "Match each responsibility.", pairs: [["Rendering a list and forwarding taps", "UI (Compose / SwiftUI)"], ["Turning repo data into screen state; handling events", "ViewModel"], ["Deciding local DB vs network; sync", "Repository"], ["Room DAO / Core Data / URLSession calls", "Data sources"]], explain: "Each layer only talks to the one below it." },
      { t: "quiz", id: "mob8-x1", q: "What does Kotlin Multiplatform typically share between Android and iOS?", options: ["Everything including UI, always", "Business logic and data layers, with native UIs on each side (sharing UI is optional)", "Only images", "Nothing useful"], answer: 1, explain: "Share logic first; UI sharing is a separate choice." },
      { t: "points", items: ["UDF: events in, one state out.", "Same layers on both platforms.", "Feature modules for build speed and boundaries.", "Consider KMP for duplicated logic, one module at a time."] },
      { t: "task", id: "mob8-t", text: "Pick one feature that exists on both apps and compare their layers. Where do they differ?" }
    ] },
  { id: "mob9", title: "Release with confidence", sub: "Flags, staged rollouts, crashes, versions", minutes: 12, goal: "Ship mobile releases safely when you can't roll back instantly.",
    blocks: [
      { t: "story", title: "You can't hotfix a phone", text: [
        "A bad web deploy is reverted in minutes. A bad app release sits on phones for weeks, and ships may update even later. So mobile releases need extra safety: <b>feature flags</b>, <b>staged rollouts</b>, <b>crash monitoring</b>, and a <b>minimum supported version</b> check.",
        "And the backend must keep serving old app versions: additive API changes only." ] },
      { t: "sort", id: "mob9-s1", title: "Safe release practice?", prompt: "Sort these.", buckets: ["Safe", "Risky"], short: ["Safe", "Risky"], items: [
        ["Play staged rollout 5% → 20% → 100% watching crash-free rate", 0, "Limits blast radius."],
        ["iOS phased release over 7 days", 0, "Same idea on the App Store."],
        ["New sync engine behind a remote flag, enabled per fleet", 0, "Turn it off without a release."],
        ["Removing an API field the current app still reads", 1, "Old apps break until users update."],
        ["No crash reporting \"for privacy\"", 1, "Use privacy-respecting crash reporting; flying blind is worse."],
        ["Forced-update screen for versions below the minimum supported", 0, "A safety valve for critical fixes."]],
        explain: "Assume old versions live for months." },
      { t: "quiz", id: "mob9-x1", q: "A crash spike appears at 10% rollout. Best move?", options: ["Push to 100% and hotfix", "Halt the rollout, turn off the flag if one is involved, fix, and release again", "Delete the app", "Wait a month"], answer: 1, explain: "Halting stops new installs of the bad version." },
      { t: "points", items: ["Feature flags + staged/phased rollouts.", "Crash-free rate as a release gate.", "Minimum supported version + forced update.", "Backend changes stay backward compatible."] },
      { t: "task", id: "mob9-t", text: "Find your app's current crash-free users rate and its oldest version still in use." }
    ] }
  ] },
{ id: "u4", title: "Unit 4 · Capstone", name: "Offline feature, both apps", blurb: "Everything together.", badge: "Mobile Lead",
  lessons: [
  { id: "mob10", title: "Capstone: an offline-ready feature", sub: "Everything, together", minutes: 20, goal: "Design and build one feature that works at sea on both platforms.",
    blocks: [
      { t: "story", title: "Your feature", text: ["Pick a feature crews use on board (noon report, checklist, defect report). Make it fully offline-capable on Android and iOS, with tests and a safe rollout." ] },
      { t: "order", id: "mob10-o1", title: "Build order", prompt: "Put the steps in order.", steps: ["Agree the entity, ids (UUID) and conflict rule with the backend team", "Local storage + repository that the UI observes", "ViewModel with one UI state; screen renders it on both platforms", "Outbox + background sync (WorkManager / BGTaskScheduler + sync on open)", "Unit tests with fakes and virtual time; one UI test", "Profile on an older device; fix main-thread work", "Ship behind a flag with a staged rollout; watch crash-free rate"], hint: "Data contract → local → UI → sync → tests → perf → release.", explain: "The contract with the backend comes first, because ids and conflicts shape everything." },
      { t: "task", id: "mob10-t1", text: "Build it (or plan it in detail with your team)." },
      { t: "task", id: "mob10-t2", text: "Test it in airplane mode, then on a throttled connection." },
      { t: "quiz", id: "mob10-x1", q: "Which decision is hardest to change later?", options: ["Button colour", "Id strategy and conflict rules shared with the backend", "Log messages", "Test names"], answer: 1, explain: "Data contracts outlive UI code." },
      { t: "points", items: ["Contract → local first → sync → tests → perf → careful release.", "Then continue to Unit 5 (advanced), or take the Final exam tab."] }
    ] }
  ] },
{ id: "u5", title: "Unit 5 · Advanced", name: "Senior mobile topics", blurb: "Declarative UI performance, navigation and deep links, push, app security, modularisation and Kotlin Multiplatform.", badge: "Mobile Architect",
  lessons: [
  { id: "mob11", title: "Compose and SwiftUI performance", sub: "Recomposition and view updates", minutes: 14, goal: "Stop declarative UIs from doing unnecessary work.",
    blocks: [
      { t: "story", title: "Redraw only what changed", text: [
        "Compose and SwiftUI rebuild UI when state changes. That's cheap when only the affected parts update, and slow when a small change makes a whole screen or list rebuild.",
        "In Compose: read state as late as possible, use stable/immutable data, give lazy lists keys, and use <code>derivedStateOf</code> for values that change less often than their inputs. In SwiftUI: keep views small, use <code>@Observable</code> (it tracks the exact properties each view reads), and give <code>ForEach</code> stable ids." ] },
      { t: "spot", id: "mob11-sp", title: "Spot the recomposition problems", prompt: "Click every line that causes extra work.", hint: "Keys, allocations in composition, and reading state too early.", lines: [
        ["LazyColumn { items(vessels) { v -> VesselRow(v) } }", true, "No key: inserting at the top recomposes and rebinds every row. Use items(vessels, key = { it.id })."],
        ["val sorted = vessels.sortedBy { it.name }   // inside the composable body", true, "Re-sorts on every recomposition. Use remember(vessels) { ... } or do it in the ViewModel."],
        ["val showTop by remember { derivedStateOf { listState.firstVisibleItemIndex > 0 } }", false, ""],
        ["Modifier.offset(y = scroll.value.dp)", true, "Reads scroll state during composition: recomposes every frame. Use the lambda version Modifier.offset { IntOffset(0, scroll.value) }."],
        ["data class VesselUi(val id: String, val name: String)   // immutable", false, ""],
        ["ForEach(vessels, id: \\.self) { VesselRow(vessel: $0) }   // SwiftUI, big structs", true, "Hashing whole structs as identity is slow and unstable. Use id: \\.id."]] },
      { t: "code", title: "Measure it", code: `// Android: Layout Inspector shows recomposition counts per composable
// Compose compiler reports show unstable classes:
composeCompiler { reportsDestination = layout.buildDirectory.dir("compose_reports") }

// SwiftUI: print why a view body re-ran (debug only)
var body: some View {
    let _ = Self._printChanges()
    ...
}`, lang: "kotlin" },
      { t: "quiz", id: "mob11-x1", q: "What does <code>derivedStateOf</code> solve?", options: ["Threading", "Recomposing only when a derived value changes, not on every input change", "Saving state across process death", "Animations"], answer: 1, explain: "E.g. scroll position changes constantly, 'show button' rarely." },
      { t: "points", items: ["Stable keys in lazy lists / ForEach ids.", "No heavy work in composable/view bodies.", "Read fast-changing state late (lambda modifiers).", "Measure recomposition counts and _printChanges."] },
      { t: "task", id: "mob11-t", text: "Open Layout Inspector on your busiest list and check recomposition counts while scrolling." }
    ] },
  { id: "mob12", title: "Navigation and deep links", sub: "Links from emails, push and other apps", minutes: 12, goal: "Open the right screen from a link, safely, on both platforms.",
    blocks: [
      { t: "story", title: "Tap the email, land on the certificate", text: [
        "\"Certificate expiring\" emails and push notifications should open the exact screen. <b>App Links</b> (Android) and <b>Universal Links</b> (iOS) use normal https URLs verified against your domain, so they open the app if installed and the website otherwise.",
        "Deep links are input from outside: validate parameters, check the user is logged in and allowed to see that record, and build a sensible back stack." ] },
      { t: "code", title: "Both platforms", code: `// Android (Navigation Compose)
composable("certificate/{id}",
    deepLinks = listOf(navDeepLink { uriPattern = "https://fleet.example/certificates/{id}" })
) { entry -> CertificateScreen(entry.arguments?.getString("id")!!) }
// + <intent-filter android:autoVerify="true"> in the manifest
// + /.well-known/assetlinks.json on the domain

// iOS (SwiftUI)
.onOpenURL { url in
    guard url.host == "fleet.example",
          url.pathComponents.count == 3, url.pathComponents[1] == "certificates" else { return }
    router.open(.certificate(id: url.pathComponents[2]))   // router checks login + permission
}
// + Associated Domains entitlement: applinks:fleet.example
// + /.well-known/apple-app-site-association on the domain`, lang: "kotlin" },
      { t: "sort", id: "mob12-s1", title: "Good deep-link handling?", prompt: "Sort these.", buckets: ["Good", "Problem"], short: ["Good", "Problem"], items: [
        ["Verified https links (App Links / Universal Links)", 0, "Other apps can't hijack them."],
        ["Custom scheme <code>fleetapp://pay?amount=…</code> that performs the action immediately", 1, "Any website could trigger it. Deep links should navigate, not act."],
        ["Redirect to login, then continue to the linked screen", 0, "Good UX and safe."],
        ["Trusting the id in the link without a permission check", 1, "Same IDOR risk as any API input."],
        ["Back button from a deep-linked screen goes to a sensible parent", 0, "Users aren't stranded."]],
        explain: "Treat links as untrusted input that only navigates." },
      { t: "quiz", id: "mob12-x1", q: "Why prefer verified https links over custom URL schemes?", options: ["Prettier", "Ownership is verified, so other apps can't claim them, and they fall back to the web", "Faster", "Required for push"], answer: 1, explain: "Any app can register a custom scheme." },
      { t: "points", items: ["App Links / Universal Links with domain verification.", "Validate params; check auth and permission.", "Links navigate; they never perform actions.", "Sensible back stack."] },
      { t: "task", id: "mob12-t", text: "Send yourself a link to a specific record in your app. Does it open the right screen on both platforms?" }
    ] },
  { id: "mob13", title: "Push notifications", sub: "FCM, APNs, and doing it respectfully", minutes: 12, goal: "Deliver useful notifications reliably on both platforms.",
    blocks: [
      { t: "story", title: "A tap on the shoulder", text: [
        "Push goes through Firebase Cloud Messaging (Android, and optionally iOS) and Apple Push Notification service. Your backend stores each device's token per user and sends through these services.",
        "Good push is relevant, actionable and rare. Use channels/categories so users can mute types, never put sensitive data in the payload (it can show on lock screens), and treat a push as a hint: the app fetches the real data on open." ] },
      { t: "code", title: "Backend send with token cleanup (firebase-admin)", code: `const res = await admin.messaging().sendEachForMulticast({
  tokens: user.deviceTokens,
  notification: { title: 'Certificate expiring', body: 'One certificate expires in 30 days' },
  data: { link: 'https://fleet.example/certificates/' + cert.id },   // ids only, no personal data
  android: { notification: { channelId: 'certificates' } },
  apns: { payload: { aps: { 'thread-id': 'certificates' } } },
});
// remove tokens that are no longer valid
res.responses.forEach((r, i) => {
  if (r.error?.code === 'messaging/registration-token-not-registered') removeToken(user.deviceTokens[i]);
});`, lang: "js" },
      { t: "sort", id: "mob13-s1", title: "Good push practice?", prompt: "Sort these.", buckets: ["Good", "Bad"], short: ["Good", "Bad"], items: [
        ["Ask for notification permission when the user turns on alerts, with an explanation", 0, "Context increases opt-in."],
        ["Ask for permission on first launch before anything else", 1, "Users decline without context."],
        ["Full crew medical details in the notification body", 1, "Shows on lock screens; sensitive data."],
        ["Separate channels: certificates, voyages, chat", 0, "Users mute what they don't need."],
        ["Deleting tokens the service reports as invalid", 0, "Keeps sends clean and fast."]],
        explain: "Relevant, controllable, and never sensitive in the payload." },
      { t: "quiz", id: "mob13-x1", q: "Why treat push as a hint and fetch data on open?", options: ["Push is slow", "Delivery isn't guaranteed and payloads are limited and visible; the server has the truth", "Required by Apple", "Saves battery"], answer: 1, explain: "Push can be delayed, dropped or collapsed." },
      { t: "points", items: ["Store tokens per user/device; clean invalid ones.", "Channels/categories; ask permission in context.", "No sensitive data in payloads; ids + deep link only.", "Fetch real data on open."] },
      { t: "task", id: "mob13-t", text: "List every push type your apps send. Could any expose sensitive data on a lock screen?" }
    ] },
  { id: "mob14", title: "Mobile app security", sub: "Storage, network, tampering", minutes: 13, goal: "Protect data on the device and in transit.",
    blocks: [
      { t: "story", title: "Phones get lost", text: [
        "Phones are lost, shared and sometimes rooted. Keep tokens in the <b>Keystore/Keychain</b>, encrypt sensitive local databases, require HTTPS everywhere, and never ship secrets in the app (anything in the binary can be extracted).",
        "For high-value apps, add <b>app integrity</b> checks (Play Integrity API, App Attest) verified on the server, and consider certificate pinning carefully (it can lock out users when certificates rotate)." ] },
      { t: "match", id: "mob14-m1", title: "Risk → defence", prompt: "Match each.", pairs: [["Stolen refresh token from app storage", "Keystore / Keychain"], ["Sensitive crew data in the local DB", "Encrypted database (e.g. SQLCipher) with key in Keystore/Keychain"], ["API key in the app binary", "Move it to the backend; the app calls your API"], ["Modified or fake app calling your API", "Play Integrity / App Attest verified server-side"], ["Data in screenshots/app switcher", "FLAG_SECURE / hide sensitive views when backgrounded"]], explain: "Assume the device and the binary can be inspected." },
      { t: "code", title: "Platform basics", code: `<!-- Android: res/xml/network_security_config.xml: no cleartext traffic -->
<network-security-config>
  <base-config cleartextTrafficPermitted="false" />
</network-security-config>

// Android: block screenshots on sensitive screens
window.setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE)

// iOS: Keychain item only available when unlocked, never synced/migrated
kSecAttrAccessible: kSecAttrAccessibleWhenUnlockedThisDeviceOnly`, lang: "xml" },
      { t: "quiz", id: "mob14-x1", q: "A third-party API key is needed by the app. Safest approach?", options: ["Obfuscate it in the binary", "Keep it on your backend and proxy the calls", "Put it in BuildConfig", "Store it in the Keychain at install"], answer: 1, explain: "Anything shipped can be extracted." },
      { t: "points", items: ["Tokens in Keystore/Keychain; encrypt sensitive local data.", "No secrets in the binary.", "HTTPS only; integrity checks for high-value APIs.", "Protect sensitive screens from screenshots."] },
      { t: "task", id: "mob14-t", text: "Decompile your own APK (jadx) or inspect your IPA strings. Is anything secret in there?" }
    ] },
  { id: "mob15", title: "Modularisation and build speed", sub: "Gradle modules, Swift packages", minutes: 12, goal: "Split large apps for faster builds and clearer ownership.",
    blocks: [
      { t: "story", title: "Five-minute builds kill flow", text: [
        "In a single-module app, changing one line can recompile everything. Splitting into <b>feature modules</b> (feature:vessels, feature:crew) and <b>core modules</b> (core:network, core:database, core:ui) means only changed modules rebuild, and boundaries become enforced by the compiler.",
        "On iOS, local <b>Swift packages</b> give the same effect. Add build caching (Gradle configuration and build cache) and keep an eye on build times like any other metric." ] },
      { t: "code", title: "A typical layout", code: `:app                     // wiring only
:feature:vessels          // UI + ViewModels for vessels
:feature:crew
:core:ui                  // design system components
:core:data                // repositories
:core:database            // Room
:core:network             // Retrofit/Ktor
:core:testing             // fakes shared by tests

# gradle.properties
org.gradle.caching=true
org.gradle.configuration-cache=true
org.gradle.parallel=true`, lang: "kotlin", note: "Rule: features never depend on other features; they talk through core modules or navigation." },
      { t: "quiz", id: "mob15-x1", q: "Why shouldn't feature:vessels depend on feature:crew?", options: ["Gradle forbids it", "It recreates a tangled monolith: changes ripple, builds slow down, ownership blurs", "It uses more memory", "Tests fail"], answer: 1, explain: "Share via core modules instead." },
      { t: "points", items: ["Feature + core modules; features independent.", "Swift packages on iOS.", "Build cache, configuration cache, parallel builds.", "Track build time."] },
      { t: "task", id: "mob15-t", text: "Run a build scan (Gradle --scan) and find the slowest task." }
    ] },
  { id: "mob16", title: "Kotlin Multiplatform in practice", sub: "Share logic, keep native UI", minutes: 13, goal: "Decide whether and how to share code between your Android and iOS apps.",
    blocks: [
      { t: "story", title: "Write the rules once", text: [
        "Your Android and iOS apps probably implement the same sync rules, validation, date maths and API models twice, with subtly different bugs. <b>Kotlin Multiplatform</b> (KMP) compiles shared Kotlin for Android and as a framework for iOS, so business logic can be written once while each app keeps its native UI.",
        "Start small: one module (models + API client, or the sync engine), consumed by both apps. Compose Multiplatform can share UI too, but that's a separate decision." ] },
      { t: "code", title: "Shared module, platform-specific bits", code: `// shared/src/commonMain/kotlin
class NoonReportValidator {
    fun validate(r: NoonReport): List<String> = buildList {
        if (r.fuelMt < 0) add("Fuel can't be negative")
        if (r.etd < r.eta) add("ETD must be after ETA")
    }
}
expect fun platformName(): String

// shared/src/androidMain/kotlin
actual fun platformName() = "Android"
// shared/src/iosMain/kotlin
actual fun platformName() = "iOS"

// Swift
let errors = NoonReportValidator().validate(r: report)`, lang: "kotlin", note: "Ktor (networking), SQLDelight or Room KMP (storage) and kotlinx.serialization are common shared libraries." },
      { t: "sort", id: "mob16-s1", title: "Good first thing to share?", prompt: "Sort these.", buckets: ["Good to share first", "Keep native (for now)"], short: ["Share", "Native"], items: [
        ["Validation rules for noon reports", 0, "Pure logic, identical on both platforms."],
        ["API models and client", 0, "One contract implementation."],
        ["Offline sync and conflict rules", 0, "Complex, bug-prone, worth writing once."],
        ["Camera and document-scanner UI", 1, "Heavily platform-specific."],
        ["Platform-specific push handling", 1, "Different APIs; small code."]],
        explain: "Share pure, duplicated, bug-prone logic first." },
      { t: "quiz", id: "mob16-x1", q: "Best way to start with KMP?", options: ["Rewrite both apps", "One shared module (e.g. models + validation) used by both apps, then expand", "Share UI first", "Only on Android"], answer: 1, explain: "Prove the workflow on something small and valuable." },
      { t: "points", items: ["KMP shares logic; UIs stay native unless you choose otherwise.", "expect/actual for platform differences.", "Start with one high-value module."] },
      { t: "task", id: "mob16-t", text: "List logic duplicated in both apps. Which piece caused the most cross-platform bugs?" }
    ] }
  ] }
  ]
};

COURSE.exam = { title: "Android + iOS Advanced final exam", pass: 80, questions: [
  { topic: "Coroutines", q: "Why avoid GlobalScope?", options: ["It's slow", "Work isn't tied to a lifecycle: leaks and can't be cancelled", "Deprecated syntax", "Only for iOS"], answer: 1, explain: "Use structured scopes." },
  { topic: "Coroutines", q: "Catching Exception around suspend calls without rethrowing CancellationException…", options: ["Is fine", "Breaks cancellation", "Speeds up code", "Is required"], answer: 1, explain: "Rethrow it." },
  { topic: "Coroutines", q: "Where should withContext(Dispatchers.IO) usually live?", options: ["In every Composable", "Inside the repository, making it main-safe", "In onCreate", "Nowhere"], answer: 1, explain: "Callers don't need to care." },
  { topic: "Coroutines", q: "One async child in coroutineScope fails. Siblings?", options: ["Keep running", "Are cancelled", "Retry", "Become daemons"], answer: 1, explain: "Use supervisorScope for independence." },
  { topic: "Flow", q: "UI state in a ViewModel is best exposed as…", options: ["A cold Flow", "StateFlow (via stateIn)", "LiveData only", "A callback"], answer: 1, explain: "Always has a current value." },
  { topic: "Flow", q: "Latest-search-wins in Flow?", options: ["flatMapConcat", "flatMapLatest", "flatMapMerge", "zip"], answer: 1, explain: "Cancels the previous." },
  { topic: "Flow", q: "Why collectAsStateWithLifecycle?", options: ["Prettier", "Stops collecting when the app is in the background", "Faster", "Required by Room"], answer: 1, explain: "Saves work and battery." },
  { topic: "Swift", q: "Why .task(id:) in SwiftUI?", options: ["Shorter", "Auto-cancels when the view disappears or id changes", "Runs on a background thread", "Needed for previews"], answer: 1, explain: "Structured, view-bound." },
  { topic: "Swift", q: "What protects shared mutable state from data races in Swift?", options: ["@State", "An actor", "A struct", "DispatchQueue.main.sync"], answer: 1, explain: "One task at a time." },
  { topic: "Swift", q: "Parallel child tasks in Swift?", options: ["Two Task {} calls", "async let or a task group", "DispatchGroup only", "Not possible"], answer: 1, explain: "Structured parallelism." },
  { topic: "Offline", q: "In offline-first apps, the UI reads from…", options: ["The API", "The local database", "A cache that expires", "UserDefaults"], answer: 1, explain: "Single source of truth." },
  { topic: "Offline", q: "Why client-generated UUIDs?", options: ["Shorter", "Create offline and make retries idempotent", "Required by SQL", "Sorting"], answer: 1, explain: "Stable ids before the server sees them." },
  { topic: "Sync", q: "Reliable background sync on Android uses…", options: ["A Service with a while loop", "WorkManager with constraints and backoff", "AlarmManager every minute", "A foreground notification always"], answer: 1, explain: "OS-friendly and retried." },
  { topic: "Sync", q: "On iOS, BGTaskScheduler…", options: ["Runs exactly on schedule", "Runs when the system decides, so also sync on app open", "Isn't available", "Runs forever"], answer: 1, explain: "Plan for the OS deciding." },
  { topic: "Conflicts", q: "Best conflict strategy for noon reports?", options: ["Last write wins", "Append-only (no edits in place)", "Ask the user", "Delete both"], answer: 1, explain: "No conflicts by design." },
  { topic: "Performance", q: "Main cause of jank?", options: ["Too many tests", "Long work on the main thread (>16 ms frames)", "Dark mode", "Using Kotlin"], answer: 1, explain: "Keep the main thread light." },
  { topic: "Performance", q: "Faster Android cold start?", options: ["Bigger APK", "Baseline Profiles and lazy SDK init", "More logging", "Splash delay"], answer: 1, explain: "Precompile hot paths; defer the rest." },
  { topic: "Testing", q: "Deterministic coroutine tests use…", options: ["Thread.sleep", "runTest with a test dispatcher (virtual time)", "Real network", "GlobalScope"], answer: 1, explain: "Delays are instant." },
  { topic: "Architecture", q: "UDF means…", options: ["Two-way binding everywhere", "Events go up to the ViewModel; one state flows down to the UI", "No ViewModels", "Global singletons"], answer: 1, explain: "Predictable state." },
  { topic: "Release", q: "Crash spike at 10% staged rollout?", options: ["Go to 100%", "Halt the rollout, flag off, fix, re-release", "Ignore", "Remove crash reporting"], answer: 1, explain: "Limit the blast radius." },
  { topic: "Compose", q: "LazyColumn items without keys cause…", options: ["Nothing", "Extra recomposition/rebinding when the list changes", "Crashes", "Memory leaks only"], answer: 1, explain: "Use key = { it.id }." },
  { topic: "Deep links", q: "Why verified https links instead of custom schemes?", options: ["Prettier", "Other apps can't claim them; web fallback", "Faster", "Required by Play"], answer: 1, explain: "Domain verification." },
  { topic: "Push", q: "What belongs in a push payload?", options: ["Full personal details", "A short message and ids/deep link; fetch data on open", "Passwords", "The whole record"], answer: 1, explain: "Payloads show on lock screens." },
  { topic: "Security", q: "A third-party API key the app needs should…", options: ["Be obfuscated in the binary", "Stay on your backend, which proxies calls", "Go in BuildConfig", "Be in strings.xml"], answer: 1, explain: "Binaries can be extracted." },
  { topic: "KMP", q: "Best first module to share with Kotlin Multiplatform?", options: ["Camera UI", "Validation and models duplicated in both apps", "Push handling", "Everything at once"], answer: 1, explain: "Pure, duplicated logic." }
] };
