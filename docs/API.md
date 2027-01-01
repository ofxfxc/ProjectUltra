# ProjectUltra API

从公开入口的 TypeScript 声明和 Doxygen 注释生成。修改源码后运行 `npm run docs` 更新。

## 核心规则　`project-ultra`

[`Act`](#engine-Act) · [`ActCheck`](#engine-ActCheck) · [`ActContext`](#engine-ActContext) · [`ActEffect`](#engine-ActEffect) · [`ActObstacle`](#engine-ActObstacle) · [`ActionCue`](#engine-ActionCue) · [`ActionResult`](#engine-ActionResult) · [`Activity`](#engine-Activity) · [`ActivityEnd`](#engine-ActivityEnd) · [`ActivityEvents`](#engine-ActivityEvents) · [`ActivityInput`](#engine-ActivityInput) · [`ActivityOptions`](#engine-ActivityOptions) · [`Actor`](#engine-Actor) · [`ActorTrack`](#engine-ActorTrack) · [`AgentSave`](#engine-AgentSave) · [`Alarm`](#engine-Alarm) · [`AnimationCursor`](#engine-AnimationCursor) · [`AnimationEvents`](#engine-AnimationEvents) · [`Animator`](#engine-Animator) · [`Arena`](#engine-Arena) · [`ArenaEvents`](#engine-ArenaEvents) · [`ArenaInput`](#engine-ArenaInput) · [`ArenaOptions`](#engine-ArenaOptions) · [`AttackIntent`](#engine-AttackIntent) · [`AttackPattern`](#engine-AttackPattern) · [`AttackTrack`](#engine-AttackTrack) · [`AwardOptions`](#engine-AwardOptions) · [`BattleChange`](#engine-BattleChange) · [`BattleEvents`](#engine-BattleEvents) · [`BattleInput`](#engine-BattleInput) · [`BattleRules`](#engine-BattleRules) · [`BattleStatus`](#engine-BattleStatus) · [`BattleStatusDelta`](#engine-BattleStatusDelta) · [`Beam`](#engine-Beam) · [`Behaviour`](#engine-Behaviour) · [`Binding`](#engine-Binding) · [`Blend`](#engine-Blend) · [`Board`](#engine-Board) · [`BoardPose`](#engine-BoardPose) · [`Bounce`](#engine-Bounce) · [`BounceRules`](#engine-BounceRules) · [`Box`](#engine-Box) · [`Bullet`](#engine-Bullet) · [`ButtonBox`](#engine-ButtonBox) · [`CameraDirector`](#engine-CameraDirector) · [`CameraEvents`](#engine-CameraEvents) · [`CameraFollow`](#engine-CameraFollow) · [`CameraFrame`](#engine-CameraFrame) · [`CameraInput`](#engine-CameraInput) · [`CameraMove`](#engine-CameraMove) · [`CameraOptions`](#engine-CameraOptions) · [`CameraPose`](#engine-CameraPose) · [`CameraRig`](#engine-CameraRig) · [`CameraShot`](#engine-CameraShot) · [`Campaign`](#engine-Campaign) · [`CampaignEvents`](#engine-CampaignEvents) · [`CampaignOptions`](#engine-CampaignOptions) · [`CampaignSave`](#engine-CampaignSave) · [`Cancel`](#engine-Cancel) · [`CastPose`](#engine-CastPose) · [`CastTiming`](#engine-CastTiming) · [`Catalog`](#engine-Catalog) · [`Change`](#engine-Change) · [`CheckpointEvents`](#engine-CheckpointEvents) · [`CheckpointInfo`](#engine-CheckpointInfo) · [`CheckpointRequest`](#engine-CheckpointRequest) · [`CheckpointResult`](#engine-CheckpointResult) · [`CheckpointStore`](#engine-CheckpointStore) · [`Checkpoints`](#engine-Checkpoints) · [`Choice`](#engine-Choice) · [`Clip`](#engine-Clip) · [`Combat`](#engine-Combat) · [`CombatPhase`](#engine-CombatPhase) · [`Command`](#engine-Command) · [`CommandContext`](#engine-CommandContext) · [`CommandEntry`](#engine-CommandEntry) · [`CommandNode`](#engine-CommandNode) · [`CommandSource`](#engine-CommandSource) · [`CommandTransform`](#engine-CommandTransform) · [`CommandTree`](#engine-CommandTree) · [`CompanionOptions`](#engine-CompanionOptions) · [`Condition`](#engine-Condition) · [`ConditionChange`](#engine-ConditionChange) · [`Contact`](#engine-Contact) · [`ContactCounts`](#engine-ContactCounts) · [`CustomPage`](#engine-CustomPage) · [`Cutscene`](#engine-Cutscene) · [`CycleCue`](#engine-CycleCue) · [`Decision`](#engine-Decision) · [`DecisionView`](#engine-DecisionView) · [`DelayedSignal`](#engine-DelayedSignal) · [`DelayedSignals`](#engine-DelayedSignals) · [`Departure`](#engine-Departure) · [`Deployment`](#engine-Deployment) · [`DeploymentResult`](#engine-DeploymentResult) · [`Detection`](#engine-Detection) · [`Diagnostics`](#engine-Diagnostics) · [`Dialogue`](#engine-Dialogue) · [`DialogueDecision`](#engine-DialogueDecision) · [`Dice`](#engine-Dice) · [`Dictionary`](#engine-Dictionary) · [`Direction`](#engine-Direction) · [`Discover`](#engine-Discover) · [`Drive`](#engine-Drive) · [`DropEntry`](#engine-DropEntry) · [`DropEvents`](#engine-DropEvents) · [`DropRequest`](#engine-DropRequest) · [`DropResult`](#engine-DropResult) · [`Effect`](#engine-Effect) · [`Emission`](#engine-Emission) · [`Emitter`](#engine-Emitter) · [`Encounter`](#engine-Encounter) · [`EncounterContext`](#engine-EncounterContext) · [`EncounterSpec`](#engine-EncounterSpec) · [`EndReason`](#engine-EndReason) · [`Enemy`](#engine-Enemy) · [`EnemyAgent`](#engine-EnemyAgent) · [`EnemyLife`](#engine-EnemyLife) · [`EnemyMove`](#engine-EnemyMove) · [`EnemyOpening`](#engine-EnemyOpening) · [`EnemyPose`](#engine-EnemyPose) · [`EnemyState`](#engine-EnemyState) · [`EnemyStrategy`](#engine-EnemyStrategy) · [`EnemyTurn`](#engine-EnemyTurn) · [`Entity`](#engine-Entity) · [`Event`](#engine-Event) · [`EventBus`](#engine-EventBus) · [`EventKey`](#engine-EventKey) · [`EventRecord`](#engine-EventRecord) · [`EventScope`](#engine-EventScope) · [`EventTargetId`](#engine-EventTargetId) · [`EventWatch`](#engine-EventWatch) · [`EventWindow`](#engine-EventWindow) · [`Exchange`](#engine-Exchange) · [`ExchangeReceipt`](#engine-ExchangeReceipt) · [`Exit`](#engine-Exit) · [`Feedback`](#engine-Feedback) · [`FeedbackSink`](#engine-FeedbackSink) · [`FieldSignal`](#engine-FieldSignal) · [`Flow`](#engine-Flow) · [`FollowOptions`](#engine-FollowOptions) · [`FollowRules`](#engine-FollowRules) · [`FollowerChange`](#engine-FollowerChange) · [`FollowerMove`](#engine-FollowerMove) · [`FollowerOrder`](#engine-FollowerOrder) · [`FollowerRequest`](#engine-FollowerRequest) · [`FollowerSave`](#engine-FollowerSave) · [`FollowerStatus`](#engine-FollowerStatus) · [`Footprint`](#engine-Footprint) · [`ForecastStep`](#engine-ForecastStep) · [`Game`](#engine-Game) · [`GameBus`](#engine-GameBus) · [`GameEvents`](#engine-GameEvents) · [`GameOptions`](#engine-GameOptions) · [`GameRole`](#engine-GameRole) · [`GameSave`](#engine-GameSave) · [`GameScope`](#engine-GameScope) · [`Gate`](#engine-Gate) · [`Gear`](#engine-Gear) · [`Gesture`](#engine-Gesture) · [`Glyph`](#engine-Glyph) · [`Gravity`](#engine-Gravity) · [`GravityContact`](#engine-GravityContact) · [`GravityOptions`](#engine-GravityOptions) · [`Graze`](#engine-Graze) · [`GrazeBonus`](#engine-GrazeBonus) · [`GrazeRules`](#engine-GrazeRules) · [`GroundSearch`](#engine-GroundSearch) · [`Hero`](#engine-Hero) · [`HeroPose`](#engine-HeroPose) · [`HeroState`](#engine-HeroState) · [`HitRule`](#engine-HitRule) · [`HitShape`](#engine-HitShape) · [`I18n`](#engine-I18n) · [`Incident`](#engine-Incident) · [`Input`](#engine-Input) · [`InputBindings`](#engine-InputBindings) · [`InputDevice`](#engine-InputDevice) · [`InputRun`](#engine-InputRun) · [`InputStroke`](#engine-InputStroke) · [`Intent`](#engine-Intent) · [`Interaction`](#engine-Interaction) · [`InventoryOptions`](#engine-InventoryOptions) · [`Item`](#engine-Item) · [`ItemPlacement`](#engine-ItemPlacement) · [`ItemStock`](#engine-ItemStock) · [`KeyPose`](#engine-KeyPose) · [`Keyframe`](#engine-Keyframe) · [`Letter`](#engine-Letter) · [`Lifetime`](#engine-Lifetime) · [`Line`](#engine-Line) · [`Lineup`](#engine-Lineup) · [`LineupPoint`](#engine-LineupPoint) · [`LineupRequest`](#engine-LineupRequest) · [`LineupTicket`](#engine-LineupTicket) · [`Listen`](#engine-Listen) · [`Loadout`](#engine-Loadout) · [`Loot`](#engine-Loot) · [`LootEvents`](#engine-LootEvents) · [`Marker`](#engine-Marker) · [`Match`](#engine-Match) · [`MemberRef`](#engine-MemberRef) · [`Memory`](#engine-Memory) · [`MemorySave`](#engine-MemorySave) · [`MemorySpace`](#engine-MemorySpace) · [`MenuButton`](#engine-MenuButton) · [`MenuChange`](#engine-MenuChange) · [`MenuContact`](#engine-MenuContact) · [`MenuContext`](#engine-MenuContext) · [`MenuEntryChange`](#engine-MenuEntryChange) · [`MenuEntryState`](#engine-MenuEntryState) · [`MenuFrame`](#engine-MenuFrame) · [`MenuHazard`](#engine-MenuHazard) · [`MenuMove`](#engine-MenuMove) · [`MenuPage`](#engine-MenuPage) · [`MenuPlacement`](#engine-MenuPlacement) · [`MenuReadout`](#engine-MenuReadout) · [`MenuRepeat`](#engine-MenuRepeat) · [`MenuScript`](#engine-MenuScript) · [`MenuSelection`](#engine-MenuSelection) · [`Message`](#engine-Message) · [`Migration`](#engine-Migration) · [`Moment`](#engine-Moment) · [`MoveDecision`](#engine-MoveDecision) · [`MoveLife`](#engine-MoveLife) · [`MoveObservation`](#engine-MoveObservation) · [`MoveProbe`](#engine-MoveProbe) · [`MoveRating`](#engine-MoveRating) · [`Movement`](#engine-Movement) · [`NPC`](#engine-NPC) · [`NativeAction`](#engine-NativeAction) · [`Navigation`](#engine-Navigation) · [`NpcChange`](#engine-NpcChange) · [`NpcCommand`](#engine-NpcCommand) · [`NpcDrive`](#engine-NpcDrive) · [`NpcFinish`](#engine-NpcFinish) · [`NpcJourney`](#engine-NpcJourney) · [`NpcMotion`](#engine-NpcMotion) · [`NpcOrder`](#engine-NpcOrder) · [`NpcOutcome`](#engine-NpcOutcome) · [`NpcPlan`](#engine-NpcPlan) · [`NpcRequest`](#engine-NpcRequest) · [`NpcStatus`](#engine-NpcStatus) · [`NpcStop`](#engine-NpcStop) · [`ObjectChange`](#engine-ObjectChange) · [`ObjectLife`](#engine-ObjectLife) · [`ObjectRequest`](#engine-ObjectRequest) · [`Observation`](#engine-Observation) · [`Observer`](#engine-Observer) · [`Obstacle`](#engine-Obstacle) · [`Option`](#engine-Option) · [`Outline`](#engine-Outline) · [`PadMapping`](#engine-PadMapping) · [`PadSample`](#engine-PadSample) · [`Panel`](#engine-Panel) · [`PanelContext`](#engine-PanelContext) · [`PanelControls`](#engine-PanelControls) · [`PanelEntry`](#engine-PanelEntry) · [`PanelEvents`](#engine-PanelEvents) · [`PanelPage`](#engine-PanelPage) · [`PanelResult`](#engine-PanelResult) · [`PanelSelection`](#engine-PanelSelection) · [`PanelStack`](#engine-PanelStack) · [`PanelTab`](#engine-PanelTab) · [`PanelView`](#engine-PanelView) · [`Particle`](#engine-Particle) · [`ParticleEvents`](#engine-ParticleEvents) · [`ParticleOptions`](#engine-ParticleOptions) · [`ParticleSeed`](#engine-ParticleSeed) · [`Particles`](#engine-Particles) · [`Patrol`](#engine-Patrol) · [`Pattern`](#engine-Pattern) · [`Payload`](#engine-Payload) · [`PhaseCrossing`](#engine-PhaseCrossing) · [`PhaseGate`](#engine-PhaseGate) · [`PickRay`](#engine-PickRay) · [`PickTilesOptions`](#engine-PickTilesOptions) · [`Pickup`](#engine-Pickup) · [`PickupRequest`](#engine-PickupRequest) · [`PickupResult`](#engine-PickupResult) · [`Pipeline`](#engine-Pipeline) · [`Plan`](#engine-Plan) · [`PlanRequest`](#engine-PlanRequest) · [`Platform`](#engine-Platform) · [`PlatformContact`](#engine-PlatformContact) · [`PlatformControl`](#engine-PlatformControl) · [`PlatformJump`](#engine-PlatformJump) · [`PlatformMotion`](#engine-PlatformMotion) · [`PlatformOptions`](#engine-PlatformOptions) · [`PlatformParty`](#engine-PlatformParty) · [`PlayRequest`](#engine-PlayRequest) · [`Playlist`](#engine-Playlist) · [`PlaylistOrder`](#engine-PlaylistOrder) · [`Plugin`](#engine-Plugin) · [`PluginContext`](#engine-PluginContext) · [`PluginHost`](#engine-PluginHost) · [`Plural`](#engine-Plural) · [`Point`](#engine-Point) · [`Point3`](#engine-Point3) · [`Pose`](#engine-Pose) · [`Pose3`](#engine-Pose3) · [`PoseOptions`](#engine-PoseOptions) · [`PoseTrack`](#engine-PoseTrack) · [`PoseView`](#engine-PoseView) · [`Position3`](#engine-Position3) · [`Powers`](#engine-Powers) · [`PracticeScenario`](#engine-PracticeScenario) · [`PracticeTurn`](#engine-PracticeTurn) · [`Prefab`](#engine-Prefab) · [`Prefabs`](#engine-Prefabs) · [`Presentation`](#engine-Presentation) · [`Pressure`](#engine-Pressure) · [`Product`](#engine-Product) · [`Project`](#engine-Project) · [`Projected`](#engine-Projected) · [`ProjectileEvent`](#engine-ProjectileEvent) · [`Projection`](#engine-Projection) · [`Pull`](#engine-Pull) · [`Pursuit`](#engine-Pursuit) · [`Query`](#engine-Query) · [`QueryTriggers`](#engine-QueryTriggers) · [`Quota`](#engine-Quota) · [`Quote`](#engine-Quote) · [`RailMap`](#engine-RailMap) · [`Rails`](#engine-Rails) · [`Reaction`](#engine-Reaction) · [`ReadyIntent`](#engine-ReadyIntent) · [`Recruit`](#engine-Recruit) · [`RecruitEntry`](#engine-RecruitEntry) · [`Recruits`](#engine-Recruits) · [`Rect`](#engine-Rect) · [`Removal`](#engine-Removal) · [`Resolution`](#engine-Resolution) · [`ResourceLine`](#engine-ResourceLine) · [`Response`](#engine-Response) · [`Retry`](#engine-Retry) · [`RetryAid`](#engine-RetryAid) · [`Reward`](#engine-Reward) · [`Rhythm`](#engine-Rhythm) · [`Room`](#engine-Room) · [`RoomVisit`](#engine-RoomVisit) · [`RosterDelta`](#engine-RosterDelta) · [`Rotation`](#engine-Rotation) · [`Round`](#engine-Round) · [`SaveFileInfo`](#engine-SaveFileInfo) · [`SaveFileOutput`](#engine-SaveFileOutput) · [`SaveFilePreview`](#engine-SaveFilePreview) · [`SaveFileResult`](#engine-SaveFileResult) · [`SaveValue`](#engine-SaveValue) · [`SceneData`](#engine-SceneData) · [`SceneSnapshot`](#engine-SceneSnapshot) · [`SceneSnapshots`](#engine-SceneSnapshots) · [`Schedule`](#engine-Schedule) · [`ScoreInput`](#engine-ScoreInput) · [`Sensor`](#engine-Sensor) · [`Shop`](#engine-Shop) · [`Shot`](#engine-Shot) · [`Signal`](#engine-Signal) · [`SignalSink`](#engine-SignalSink) · [`SimulationPhase`](#engine-SimulationPhase) · [`Skill`](#engine-Skill) · [`Slot`](#engine-Slot) · [`Sold`](#engine-Sold) · [`Soul`](#engine-Soul) · [`SoulMode`](#engine-SoulMode) · [`SoulMotion`](#engine-SoulMotion) · [`Space`](#engine-Space) · [`Speech`](#engine-Speech) · [`SpeechFrame`](#engine-SpeechFrame) · [`Spread`](#engine-Spread) · [`SpriteClips`](#engine-SpriteClips) · [`SpriteFrame`](#engine-SpriteFrame) · [`Stage`](#engine-Stage) · [`StageActor`](#engine-StageActor) · [`StateChange`](#engine-StateChange) · [`StateContext`](#engine-StateContext) · [`StateEvents`](#engine-StateEvents) · [`StateMachine`](#engine-StateMachine) · [`StateNode`](#engine-StateNode) · [`StateOptions`](#engine-StateOptions) · [`StateRule`](#engine-StateRule) · [`StateView`](#engine-StateView) · [`StorageSelection`](#engine-StorageSelection) · [`StoreSelection`](#engine-StoreSelection) · [`StoryAction`](#engine-StoryAction) · [`StoryFacts`](#engine-StoryFacts) · [`Strike`](#engine-Strike) · [`StrikeGrade`](#engine-StrikeGrade) · [`StrikeLane`](#engine-StrikeLane) · [`Subject`](#engine-Subject) · [`SubjectFilter`](#engine-SubjectFilter) · [`SurfaceHit`](#engine-SurfaceHit) · [`TargetReadout`](#engine-TargetReadout) · [`Task`](#engine-Task) · [`TeamTurn`](#engine-TeamTurn) · [`TensionReadout`](#engine-TensionReadout) · [`Text`](#engine-Text) · [`TextArea`](#engine-TextArea) · [`TextFields`](#engine-TextFields) · [`TileAnimation`](#engine-TileAnimation) · [`TileBinding`](#engine-TileBinding) · [`TileBoard`](#engine-TileBoard) · [`TileCell`](#engine-TileCell) · [`TileChange`](#engine-TileChange) · [`TileChunk`](#engine-TileChunk) · [`TileChunks`](#engine-TileChunks) · [`TileCrossing`](#engine-TileCrossing) · [`TileDelta`](#engine-TileDelta) · [`TileEdit`](#engine-TileEdit) · [`TileHit`](#engine-TileHit) · [`TileLayer`](#engine-TileLayer) · [`TileMap`](#engine-TileMap) · [`TilePlane`](#engine-TilePlane) · [`TileProperties`](#engine-TileProperties) · [`TileRequest`](#engine-TileRequest) · [`TileRule`](#engine-TileRule) · [`TileSet`](#engine-TileSet) · [`TiledDecoding`](#engine-TiledDecoding) · [`TiledOptions`](#engine-TiledOptions) · [`Timeline`](#engine-Timeline) · [`TimingChart`](#engine-TimingChart) · [`Topic`](#engine-Topic) · [`Track`](#engine-Track) · [`Transaction`](#engine-Transaction) · [`Transform`](#engine-Transform) · [`Transform3`](#engine-Transform3) · [`Travel`](#engine-Travel) · [`TriggerEdge`](#engine-TriggerEdge) · [`TriggerEvents`](#engine-TriggerEvents) · [`TriggerOptions`](#engine-TriggerOptions) · [`TriggerRule`](#engine-TriggerRule) · [`TriggerSet`](#engine-TriggerSet) · [`TriggerState`](#engine-TriggerState) · [`TriggerTiming`](#engine-TriggerTiming) · [`TurnForecast`](#engine-TurnForecast) · [`UtilityAI`](#engine-UtilityAI) · [`UtilityAction`](#engine-UtilityAction) · [`UtilityEvents`](#engine-UtilityEvents) · [`UtilityOptions`](#engine-UtilityOptions) · [`UtilityScore`](#engine-UtilityScore) · [`Velocity`](#engine-Velocity) · [`Verdict`](#engine-Verdict) · [`ViewOptions`](#engine-ViewOptions) · [`VitalsChange`](#engine-VitalsChange) · [`VitalsReadout`](#engine-VitalsReadout) · [`Volley`](#engine-Volley) · [`WaveFactory`](#engine-WaveFactory) · [`WaveFrame`](#engine-WaveFrame) · [`WaveMark`](#engine-WaveMark) · [`WaveReport`](#engine-WaveReport) · [`WaveRun`](#engine-WaveRun) · [`WaveTape`](#engine-WaveTape) · [`WaveTransition`](#engine-WaveTransition) · [`World`](#engine-World) · [`WorldCamera`](#engine-WorldCamera) · [`WorldContext`](#engine-WorldContext) · [`WorldEvents`](#engine-WorldEvents) · [`WorldInput`](#engine-WorldInput) · [`WorldPick`](#engine-WorldPick) · [`WorldSave`](#engine-WorldSave) · [`advanceGait`](#engine-advanceGait) · [`advanceTime`](#engine-advanceTime) · [`allyEffect`](#engine-allyEffect) · [`battleItem`](#engine-battleItem) · [`beam`](#engine-beam) · [`beat`](#engine-beat) · [`bindEach`](#engine-bindEach) · [`bindQuery`](#engine-bindQuery) · [`bindTiles`](#engine-bindTiles) · [`bindWhen`](#engine-bindWhen) · [`cameraFor`](#engine-cameraFor) · [`canSee`](#engine-canSee) · [`castPose`](#engine-castPose) · [`combineGraze`](#engine-combineGraze) · [`composeWaves`](#engine-composeWaves) · [`continuousGraze`](#engine-continuousGraze) · [`copyValue`](#engine-copyValue) · [`createArena`](#engine-createArena) · [`crossedLevels`](#engine-crossedLevels) · [`cursorPoint`](#engine-cursorPoint) · [`curve`](#engine-curve) · [`defaultButtons`](#engine-defaultButtons) · [`defaultKeys`](#engine-defaultKeys) · [`departureSeal`](#engine-departureSeal) · [`describeEffect`](#engine-describeEffect) · [`describeItem`](#engine-describeItem) · [`drop`](#engine-drop) · [`easeValue`](#engine-easeValue) · [`engineMessages`](#engine-engineMessages) · [`fieldDefaults`](#engine-fieldDefaults) · [`fieldHealing`](#engine-fieldHealing) · [`flatView`](#engine-flatView) · [`gamepadActions`](#engine-gamepadActions) · [`gearSlots`](#engine-gearSlots) · [`glyphOffset`](#engine-glyphOffset) · [`impactTime`](#engine-impactTime) · [`importTiled`](#engine-importTiled) · [`interactionPoint`](#engine-interactionPoint) · [`layout`](#engine-layout) · [`loadTiled`](#engine-loadTiled) · [`matchLocale`](#engine-matchLocale) · [`menuPage`](#engine-menuPage) · [`menuReadout`](#engine-menuReadout) · [`npcContactRadius`](#engine-npcContactRadius) · [`objectBody`](#engine-objectBody) · [`openGround`](#engine-openGround) · [`padDirection`](#engine-padDirection) · [`paginate`](#engine-paginate) · [`partyBand`](#engine-partyBand) · [`pickTiles`](#engine-pickTiles) · [`plainSpeech`](#engine-plainSpeech) · [`playback`](#engine-playback) · [`playlistOrders`](#engine-playlistOrders) · [`pluginAPI`](#engine-pluginAPI) · [`practiceArena`](#engine-practiceArena) · [`practiceCount`](#engine-practiceCount) · [`practiceName`](#engine-practiceName) · [`practiceTop`](#engine-practiceTop) · [`readSaveFile`](#engine-readSaveFile) · [`recruits`](#engine-recruits) · [`regularOutline`](#engine-regularOutline) · [`restGait`](#engine-restGait) · [`ring`](#engine-ring) · [`routeActivity`](#engine-routeActivity) · [`sampleCast`](#engine-sampleCast) · [`saveFileLimit`](#engine-saveFileLimit) · [`sceneSubjects`](#engine-sceneSubjects) · [`sequence`](#engine-sequence) · [`sightArea`](#engine-sightArea) · [`spokenBetween`](#engine-spokenBetween) · [`spread`](#engine-spread) · [`spriteGrid`](#engine-spriteGrid) · [`statusReadout`](#engine-statusReadout) · [`targetReadout`](#engine-targetReadout) · [`tensionReadout`](#engine-tensionReadout) · [`tileAt`](#engine-tileAt) · [`tileFrame`](#engine-tileFrame) · [`tileWindow`](#engine-tileWindow) · [`topActivity`](#engine-topActivity) · [`typeset`](#engine-typeset) · [`validSpeechMarkup`](#engine-validSpeechMarkup) · [`vitalsReadout`](#engine-vitalsReadout) · [`walking`](#engine-walking) · [`watch`](#engine-watch) · [`worldCamera`](#engine-worldCamera) · [`writeSaveFile`](#engine-writeSaveFile)

## Canvas 播放器　`project-ultra/player`

[`ActionPose`](#player-ActionPose) · [`ActivityView`](#player-ActivityView) · [`ActorIcon`](#player-ActorIcon) · [`ActorMark`](#player-ActorMark) · [`ActorMarkView`](#player-ActorMarkView) · [`AimContext`](#player-AimContext) · [`AimLayout`](#player-AimLayout) · [`AimStyle`](#player-AimStyle) · [`AimView`](#player-AimView) · [`ArenaView`](#player-ArenaView) · [`ArtMatch`](#player-ArtMatch) · [`ArtSignal`](#player-ArtSignal) · [`AssetStyle`](#player-AssetStyle) · [`Attachment`](#player-Attachment) · [`AttachmentLayer`](#player-AttachmentLayer) · [`AttachmentPose`](#player-AttachmentPose) · [`AttachmentView`](#player-AttachmentView) · [`AudioEffect`](#player-AudioEffect) · [`AudioTrack`](#player-AudioTrack) · [`BackdropStyle`](#player-BackdropStyle) · [`BackdropView`](#player-BackdropView) · [`BattleLook`](#player-BattleLook) · [`BattleLookStack`](#player-BattleLookStack) · [`BattleRelation`](#player-BattleRelation) · [`BattleView`](#player-BattleView) · [`BillboardOptions`](#player-BillboardOptions) · [`BoardView`](#player-BoardView) · [`BoxSkin`](#player-BoxSkin) · [`BubbleLayout`](#player-BubbleLayout) · [`BubblePainter`](#player-BubblePainter) · [`BubbleStyle`](#player-BubbleStyle) · [`BubbleTheme`](#player-BubbleTheme) · [`BubbleView`](#player-BubbleView) · [`ButtonAction`](#player-ButtonAction) · [`ChoiceArea`](#player-ChoiceArea) · [`ContactPainter`](#player-ContactPainter) · [`ControlChange`](#player-ControlChange) · [`ControlScheme`](#player-ControlScheme) · [`Costume`](#player-Costume) · [`CostumeOptions`](#player-CostumeOptions) · [`CostumeView`](#player-CostumeView) · [`Cue`](#player-Cue) · [`DepthContext`](#player-DepthContext) · [`DepthStyle`](#player-DepthStyle) · [`DescriptionView`](#player-DescriptionView) · [`DialogueBox`](#player-DialogueBox) · [`DialogueLayout`](#player-DialogueLayout) · [`DialoguePanel`](#player-DialoguePanel) · [`DialogueStyle`](#player-DialogueStyle) · [`DialogueTheme`](#player-DialogueTheme) · [`DirectorOptions`](#player-DirectorOptions) · [`EnemyPlacement`](#player-EnemyPlacement) · [`Extensions`](#player-Extensions) · [`FaceColors`](#player-FaceColors) · [`FaceLabels`](#player-FaceLabels) · [`FaceMaterial`](#player-FaceMaterial) · [`FieldEffects`](#player-FieldEffects) · [`FormationContext`](#player-FormationContext) · [`FrameSource`](#player-FrameSource) · [`Frames`](#player-Frames) · [`FramesOptions`](#player-FramesOptions) · [`GuideCard`](#player-GuideCard) · [`GuideEntry`](#player-GuideEntry) · [`GuideLayout`](#player-GuideLayout) · [`GuideOptions`](#player-GuideOptions) · [`GuideRow`](#player-GuideRow) · [`GuideView`](#player-GuideView) · [`HealthNumberView`](#player-HealthNumberView) · [`HelperView`](#player-HelperView) · [`HostedClient`](#player-HostedClient) · [`HostedSession`](#player-HostedSession) · [`InventoryCard`](#player-InventoryCard) · [`InventoryCardContext`](#player-InventoryCardContext) · [`InventoryCardStyle`](#player-InventoryCardStyle) · [`InventoryCardView`](#player-InventoryCardView) · [`KeyAction`](#player-KeyAction) · [`ListRow`](#player-ListRow) · [`ListStyle`](#player-ListStyle) · [`ListView`](#player-ListView) · [`LocalPose`](#player-LocalPose) · [`LookContext`](#player-LookContext) · [`LookOptions`](#player-LookOptions) · [`LookPart`](#player-LookPart) · [`LoopOptions`](#player-LoopOptions) · [`MenuHit`](#player-MenuHit) · [`Mode`](#player-Mode) · [`ModelGeometry`](#player-ModelGeometry) · [`ModelOptions`](#player-ModelOptions) · [`MusicScene`](#player-MusicScene) · [`PaintLayer`](#player-PaintLayer) · [`Painter`](#player-Painter) · [`ParticlePainter`](#player-ParticlePainter) · [`PartyCardBand`](#player-PartyCardBand) · [`PartyCardContext`](#player-PartyCardContext) · [`PartyCardLayout`](#player-PartyCardLayout) · [`PartyCardStyle`](#player-PartyCardStyle) · [`PartyCardView`](#player-PartyCardView) · [`PartyFormationContext`](#player-PartyFormationContext) · [`PartyPlacement`](#player-PartyPlacement) · [`PartyPose`](#player-PartyPose) · [`PixelFrames`](#player-PixelFrames) · [`PixelGeometry`](#player-PixelGeometry) · [`PixelHit`](#player-PixelHit) · [`PixelModel`](#player-PixelModel) · [`PixelStage`](#player-PixelStage) · [`PixelTexture`](#player-PixelTexture) · [`PlayDecision`](#player-PlayDecision) · [`Player`](#player-Player) · [`PlayerControls`](#player-PlayerControls) · [`PluginKit`](#player-PluginKit) · [`PluginModule`](#player-PluginModule) · [`PluginSource`](#player-PluginSource) · [`Portrait`](#player-Portrait) · [`ProfileOptions`](#player-ProfileOptions) · [`ProjectedView`](#player-ProjectedView) · [`ProjectileView`](#player-ProjectileView) · [`RecordedVoice`](#player-RecordedVoice) · [`ReliefView`](#player-ReliefView) · [`SaveLayout`](#player-SaveLayout) · [`SavePage`](#player-SavePage) · [`SavePointOptions`](#player-SavePointOptions) · [`SceneMotion`](#player-SceneMotion) · [`SceneTrack`](#player-SceneTrack) · [`SceneTrackView`](#player-SceneTrackView) · [`Score`](#player-Score) · [`SessionHost`](#player-SessionHost) · [`SessionStatus`](#player-SessionStatus) · [`Skin`](#player-Skin) · [`SoulPainter`](#player-SoulPainter) · [`SoundLevels`](#player-SoundLevels) · [`SpriteAxis`](#player-SpriteAxis) · [`SpriteCache`](#player-SpriteCache) · [`SpriteDirector`](#player-SpriteDirector) · [`SpriteOptions`](#player-SpriteOptions) · [`SpriteRequest`](#player-SpriteRequest) · [`SpriteSample`](#player-SpriteSample) · [`SpriteTrackOptions`](#player-SpriteTrackOptions) · [`SpriteView`](#player-SpriteView) · [`StorageColumn`](#player-StorageColumn) · [`StorageLayout`](#player-StorageLayout) · [`StorageOptions`](#player-StorageOptions) · [`StoragePage`](#player-StoragePage) · [`StorageRow`](#player-StorageRow) · [`StorageRules`](#player-StorageRules) · [`StorageTrack`](#player-StorageTrack) · [`StoreActions`](#player-StoreActions) · [`StoreLayout`](#player-StoreLayout) · [`StoreRecipe`](#player-StoreRecipe) · [`StoreRow`](#player-StoreRow) · [`StoreRules`](#player-StoreRules) · [`StoreTopic`](#player-StoreTopic) · [`StoreView`](#player-StoreView) · [`StorefrontOptions`](#player-StorefrontOptions) · [`StoryProfile`](#player-StoryProfile) · [`Storyboard`](#player-Storyboard) · [`StoryboardHost`](#player-StoryboardHost) · [`StrikeContext`](#player-StrikeContext) · [`StrikeStyle`](#player-StrikeStyle) · [`StrikeView`](#player-StrikeView) · [`StyleLayer`](#player-StyleLayer) · [`Surface`](#player-Surface) · [`SurfaceStyle`](#player-SurfaceStyle) · [`SynthScore`](#player-SynthScore) · [`TargetBadge`](#player-TargetBadge) · [`TargetBadgeView`](#player-TargetBadgeView) · [`TargetCaptionView`](#player-TargetCaptionView) · [`TargetColumn`](#player-TargetColumn) · [`TargetMeter`](#player-TargetMeter) · [`TargetRow`](#player-TargetRow) · [`TargetStatView`](#player-TargetStatView) · [`TargetStyle`](#player-TargetStyle) · [`TargetView`](#player-TargetView) · [`TensionFlow`](#player-TensionFlow) · [`TensionLayout`](#player-TensionLayout) · [`TensionMark`](#player-TensionMark) · [`TensionMarkView`](#player-TensionMarkView) · [`TensionPart`](#player-TensionPart) · [`TensionStyle`](#player-TensionStyle) · [`TensionView`](#player-TensionView) · [`Theme`](#player-Theme) · [`TitleContext`](#player-TitleContext) · [`TitleLayout`](#player-TitleLayout) · [`TitleOptions`](#player-TitleOptions) · [`TitleRow`](#player-TitleRow) · [`TitleRowView`](#player-TitleRowView) · [`TitleStyle`](#player-TitleStyle) · [`TitleView`](#player-TitleView) · [`Tone`](#player-Tone) · [`TouchLayout`](#player-TouchLayout) · [`Typeface`](#player-Typeface) · [`UnitAction`](#player-UnitAction) · [`UnitCue`](#player-UnitCue) · [`ViewSwitch`](#player-ViewSwitch) · [`ViewSwitchContext`](#player-ViewSwitchContext) · [`ViewSwitchPanel`](#player-ViewSwitchPanel) · [`ViewSwitchStyle`](#player-ViewSwitchStyle) · [`VisualArea`](#player-VisualArea) · [`VisualEffects`](#player-VisualEffects) · [`VisualMode`](#player-VisualMode) · [`VisualPreferences`](#player-VisualPreferences) · [`Voice`](#player-Voice) · [`VoiceBank`](#player-VoiceBank) · [`WalkerContext`](#player-WalkerContext) · [`WorldView`](#player-WorldView) · [`WriteTone`](#player-WriteTone) · [`actionPose`](#player-actionPose) · [`actorBounds`](#player-actorBounds) · [`actorIcons`](#player-actorIcons) · [`actorMarkBox`](#player-actorMarkBox) · [`aimLayout`](#player-aimLayout) · [`applyArt`](#player-applyArt) · [`applyBattleLook`](#player-applyBattleLook) · [`arrangeLoop`](#player-arrangeLoop) · [`artStyle`](#player-artStyle) · [`assignButton`](#player-assignButton) · [`assignKey`](#player-assignKey) · [`bakePixels`](#player-bakePixels) · [`balloon`](#player-balloon) · [`battleSlots`](#player-battleSlots) · [`bindAttachment`](#player-bindAttachment) · [`bindSpriteTrack`](#player-bindSpriteTrack) · [`bindTouchChoice`](#player-bindTouchChoice) · [`bindTouchControls`](#player-bindTouchControls) · [`blends`](#player-blends) · [`buttonActions`](#player-buttonActions) · [`buttonLabel`](#player-buttonLabel) · [`captionSpace`](#player-captionSpace) · [`composeLoop`](#player-composeLoop) · [`controlBindings`](#player-controlBindings) · [`controlEvents`](#player-controlEvents) · [`controlScheme`](#player-controlScheme) · [`costumeBounds`](#player-costumeBounds) · [`costumeFrame`](#player-costumeFrame) · [`coversScene`](#player-coversScene) · [`createStoryboard`](#player-createStoryboard) · [`crossDirection`](#player-crossDirection) · [`decodeAudio`](#player-decodeAudio) · [`disposeAudio`](#player-disposeAudio) · [`drawActivity`](#player-drawActivity) · [`drawArena`](#player-drawArena) · [`drawAsset`](#player-drawAsset) · [`drawAssetRegion`](#player-drawAssetRegion) · [`drawBackdrop`](#player-drawBackdrop) · [`drawBattle`](#player-drawBattle) · [`drawFieldGeometry`](#player-drawFieldGeometry) · [`drawMenuGeometry`](#player-drawMenuGeometry) · [`drawParticles`](#player-drawParticles) · [`drawSprite`](#player-drawSprite) · [`drawTiles`](#player-drawTiles) · [`drawViewSwitch`](#player-drawViewSwitch) · [`enemyPlacement`](#player-enemyPlacement) · [`enemyPoses`](#player-enemyPoses) · [`enemySlots`](#player-enemySlots) · [`faceLabels`](#player-faceLabels) · [`fallbackFonts`](#player-fallbackFonts) · [`fireBattleArt`](#player-fireBattleArt) · [`fitLabel`](#player-fitLabel) · [`fitPixels`](#player-fitPixels) · [`foeAnchor`](#player-foeAnchor) · [`guideHit`](#player-guideHit) · [`guideLayout`](#player-guideLayout) · [`heartShield`](#player-heartShield) · [`invalidateBubble`](#player-invalidateBubble) · [`inventoryCards`](#player-inventoryCards) · [`keyActions`](#player-keyActions) · [`keyLabel`](#player-keyLabel) · [`label`](#player-label) · [`layers`](#player-layers) · [`layoutBubble`](#player-layoutBubble) · [`layoutDialogue`](#player-layoutDialogue) · [`lifeText`](#player-lifeText) · [`loadSprite`](#player-loadSprite) · [`localMatrix`](#player-localMatrix) · [`localSlots`](#player-localSlots) · [`lookFields`](#player-lookFields) · [`lookupArt`](#player-lookupArt) · [`menuHit`](#player-menuHit) · [`music`](#player-music) · [`nightCounter`](#player-nightCounter) · [`npcCostume`](#player-npcCostume) · [`openTargetGuide`](#player-openTargetGuide) · [`paintActorMark`](#player-paintActorMark) · [`paintAim`](#player-paintAim) · [`paintDescription`](#player-paintDescription) · [`paintEntry`](#player-paintEntry) · [`paintFaceButtons`](#player-paintFaceButtons) · [`paintGuide`](#player-paintGuide) · [`paintHealthNumber`](#player-paintHealthNumber) · [`paintHelper`](#player-paintHelper) · [`paintInventoryCard`](#player-paintInventoryCard) · [`paintPartyCard`](#player-paintPartyCard) · [`paintPartyLife`](#player-paintPartyLife) · [`paintSavePoint`](#player-paintSavePoint) · [`paintSceneTrack`](#player-paintSceneTrack) · [`paintStorage`](#player-paintStorage) · [`paintStore`](#player-paintStore) · [`paintStrike`](#player-paintStrike) · [`paintTarget`](#player-paintTarget) · [`paintTargetBadge`](#player-paintTargetBadge) · [`paintTargetCaption`](#player-paintTargetCaption) · [`paintTargetStat`](#player-paintTargetStat) · [`paintTension`](#player-paintTension) · [`paintTensionFill`](#player-paintTensionFill) · [`paintTensionLabel`](#player-paintTensionLabel) · [`paintTensionMark`](#player-paintTensionMark) · [`paintTitle`](#player-paintTitle) · [`paintViewSwitch`](#player-paintViewSwitch) · [`partyAnchor`](#player-partyAnchor) · [`partyCardLayout`](#player-partyCardLayout) · [`partyCards`](#player-partyCards) · [`partyPlacement`](#player-partyPlacement) · [`pauseAudio`](#player-pauseAudio) · [`pixelTexture`](#player-pixelTexture) · [`playEffect`](#player-playEffect) · [`playerMessages`](#player-playerMessages) · [`pluginKit`](#player-pluginKit) · [`pluginTag`](#player-pluginTag) · [`populateLanguages`](#player-populateLanguages) · [`practiceFrame`](#player-practiceFrame) · [`prepareSpeech`](#player-prepareSpeech) · [`prepareSprite`](#player-prepareSprite) · [`present`](#player-present) · [`readBattleLook`](#player-readBattleLook) · [`readPlugin`](#player-readPlugin) · [`readPluginSource`](#player-readPluginSource) · [`repeats`](#player-repeats) · [`sampleSprite`](#player-sampleSprite) · [`sampleSpriteFrame`](#player-sampleSpriteFrame) · [`saveHit`](#player-saveHit) · [`saveLayout`](#player-saveLayout) · [`savePoint`](#player-savePoint) · [`sceneLoop`](#player-sceneLoop) · [`scenePose`](#player-scenePose) · [`setEffect`](#player-setEffect) · [`setMix`](#player-setMix) · [`sfx`](#player-sfx) · [`shopkeepers`](#player-shopkeepers) · [`soulHint`](#player-soulHint) · [`spriteBounds`](#player-spriteBounds) · [`spriteCostume`](#player-spriteCostume) · [`spriteCues`](#player-spriteCues) · [`spriteInkBounds`](#player-spriteInkBounds) · [`startPacked`](#player-startPacked) · [`stickDirection`](#player-stickDirection) · [`storageBox`](#player-storageBox) · [`storageHit`](#player-storageHit) · [`storageLayout`](#player-storageLayout) · [`storeHit`](#player-storeHit) · [`storeLayout`](#player-storeLayout) · [`storeRows`](#player-storeRows) · [`storefront`](#player-storefront) · [`styles`](#player-styles) · [`switchHit`](#player-switchHit) · [`targetGuide`](#player-targetGuide) · [`targetGuideCard`](#player-targetGuideCard) · [`targetLayout`](#player-targetLayout) · [`tempo`](#player-tempo) · [`tensionLayout`](#player-tensionLayout) · [`tensionLevel`](#player-tensionLevel) · [`tensionMarkLayout`](#player-tensionMarkLayout) · [`tensionMarks`](#player-tensionMarks) · [`tensionPoint`](#player-tensionPoint) · [`tensionRange`](#player-tensionRange) · [`titleCapacity`](#player-titleCapacity) · [`titleHit`](#player-titleHit) · [`titleLayout`](#player-titleLayout) · [`titlePages`](#player-titlePages) · [`titlePanel`](#player-titlePanel) · [`titlePreview`](#player-titlePreview) · [`titleRows`](#player-titleRows) · [`titleScreen`](#player-titleScreen) · [`titleSides`](#player-titleSides) · [`titleSky`](#player-titleSky) · [`toggleAudio`](#player-toggleAudio) · [`touchLayout`](#player-touchLayout) · [`traceBoundary`](#player-traceBoundary) · [`unlock`](#player-unlock) · [`useVisuals`](#player-useVisuals) · [`viewSwitch`](#player-viewSwitch) · [`visualEffects`](#player-visualEffects) · [`visualModes`](#player-visualModes) · [`voiceBank`](#player-voiceBank) · [`voicePCM`](#player-voicePCM) · [`voices`](#player-voices) · [`walkingPoses`](#player-walkingPoses) · [`watchUnitCues`](#player-watchUnitCues) · [`wrapProjectile`](#player-wrapProjectile)

## 创作校验　`project-ultra/author`

[`ArtBinding`](#author-ArtBinding) · [`ArtBook`](#author-ArtBook) · [`ArtOutput`](#author-ArtOutput) · [`ArtRoute`](#author-ArtRoute) · [`ArtSource`](#author-ArtSource) · [`CheckOptions`](#author-CheckOptions) · [`ProjectReport`](#author-ProjectReport) · [`Raster`](#author-Raster) · [`ReviewOptions`](#author-ReviewOptions) · [`SpriteAsset`](#author-SpriteAsset) · [`TranscriptEntry`](#author-TranscriptEntry) · [`TransferOptions`](#author-TransferOptions) · [`TranslationFile`](#author-TranslationFile) · [`TranslationIssue`](#author-TranslationIssue) · [`WaveReview`](#author-WaveReview) · [`WaveTransfer`](#author-WaveTransfer) · [`artBytes`](#author-artBytes) · [`artLimits`](#author-artLimits) · [`assertInput`](#author-assertInput) · [`assertProject`](#author-assertProject) · [`checkCatalogs`](#author-checkCatalogs) · [`copyBinding`](#author-copyBinding) · [`createSpriteAsset`](#author-createSpriteAsset) · [`decodePng`](#author-decodePng) · [`decodeQoi`](#author-decodeQoi) · [`encodePng`](#author-encodePng) · [`encodeQoi`](#author-encodeQoi) · [`exportTranslation`](#author-exportTranslation) · [`importAseprite`](#author-importAseprite) · [`inputChoice`](#author-inputChoice) · [`inputInteger`](#author-inputInteger) · [`inputObject`](#author-inputObject) · [`readArtBook`](#author-readArtBook) · [`readSpriteAsset`](#author-readSpriteAsset) · [`readTranslation`](#author-readTranslation) · [`reviewWave`](#author-reviewWave) · [`reviseSprite`](#author-reviseSprite) · [`routeLimits`](#author-routeLimits) · [`spriteLimits`](#author-spriteLimits) · [`spritePixels`](#author-spritePixels) · [`transcript`](#author-transcript) · [`transferWave`](#author-transferWave) · [`validateProject`](#author-validateProject)

## 弹幕时间轴　`project-ultra/chart`

[`Channel`](#chart-Channel) · [`Chart`](#chart-Chart) · [`ChartEvent`](#chart-ChartEvent) · [`ChartFile`](#chart-ChartFile) · [`ChartOptions`](#chart-ChartOptions) · [`ChartStages`](#chart-ChartStages) · [`Cue`](#chart-Cue) · [`CueKind`](#chart-CueKind) · [`Fire`](#chart-Fire) · [`Frame`](#chart-Frame) · [`Heart`](#chart-Heart) · [`Impact`](#chart-Impact) · [`Mark`](#chart-Mark) · [`Picture`](#chart-Picture) · [`Played`](#chart-Played) · [`Schedule`](#chart-Schedule) · [`Source`](#chart-Source) · [`WaveBacking`](#chart-WaveBacking) · [`Write`](#chart-Write) · [`backingBounds`](#chart-backingBounds) · [`brushes`](#chart-brushes) · [`budget`](#chart-budget) · [`channels`](#chart-channels) · [`chartPattern`](#chart-chartPattern) · [`controls`](#chart-controls) · [`createChart`](#chart-createChart) · [`inkForShots`](#chart-inkForShots) · [`mergeCharts`](#chart-mergeCharts) · [`newCue`](#chart-newCue) · [`onCue`](#chart-onCue) · [`pictureOf`](#chart-pictureOf) · [`readBacking`](#chart-readBacking) · [`readChart`](#chart-readChart) · [`readChartFile`](#chart-readChartFile) · [`shareChart`](#chart-shareChart) · [`soundKeys`](#chart-soundKeys) · [`waveNameLimit`](#chart-waveNameLimit) · [`writes`](#chart-writes)

## 可选绘制工具　`project-ultra/kit`

[`Cast`](#kit-Cast) · [`CastItem`](#kit-CastItem) · [`Drift`](#kit-Drift) · [`FieldAppearance`](#kit-FieldAppearance) · [`FieldCard`](#kit-FieldCard) · [`FieldPaint`](#kit-FieldPaint) · [`FieldPanel`](#kit-FieldPanel) · [`FixtureIcon`](#kit-FixtureIcon) · [`FixturePose`](#kit-FixturePose) · [`GardenPaint`](#kit-GardenPaint) · [`GardenReader`](#kit-GardenReader) · [`GardenTile`](#kit-GardenTile) · [`Ink`](#kit-Ink) · [`InkVersion`](#kit-InkVersion) · [`LocalStamp`](#kit-LocalStamp) · [`PanelPose`](#kit-PanelPose) · [`Parallax`](#kit-Parallax) · [`ParallaxItem`](#kit-ParallaxItem) · [`Phenomenon`](#kit-Phenomenon) · [`Pixel`](#kit-Pixel) · [`ProjectedField`](#kit-ProjectedField) · [`PromptLayout`](#kit-PromptLayout) · [`PromptOptions`](#kit-PromptOptions) · [`Prop`](#kit-Prop) · [`StampKey`](#kit-StampKey) · [`TileContour`](#kit-TileContour) · [`TileEdge`](#kit-TileEdge) · [`Weather`](#kit-Weather) · [`WeatherChange`](#kit-WeatherChange) · [`WeatherField`](#kit-WeatherField) · [`WeatherOptions`](#kit-WeatherOptions) · [`beacon`](#kit-beacon) · [`castAreas`](#kit-castAreas) · [`castBody`](#kit-castBody) · [`castFocus`](#kit-castFocus) · [`clearWeather`](#kit-clearWeather) · [`collectCast`](#kit-collectCast) · [`createTheme`](#kit-createTheme) · [`drawCast`](#kit-drawCast) · [`drawEnemy`](#kit-drawEnemy) · [`drawFixture`](#kit-drawFixture) · [`drawGarden`](#kit-drawGarden) · [`drawGardenTile`](#kit-drawGardenTile) · [`drawHarbor`](#kit-drawHarbor) · [`drawParty`](#kit-drawParty) · [`drawPortrait`](#kit-drawPortrait) · [`drawPrompt`](#kit-drawPrompt) · [`drawWalker`](#kit-drawWalker) · [`envoyInks`](#kit-envoyInks) · [`facet`](#kit-facet) · [`fieldCards`](#kit-fieldCards) · [`fixtureIcons`](#kit-fixtureIcons) · [`foldPanel`](#kit-foldPanel) · [`frame`](#kit-frame) · [`gardenId`](#kit-gardenId) · [`gardenKind`](#kit-gardenKind) · [`gardenSize`](#kit-gardenSize) · [`gardenSolids`](#kit-gardenSolids) · [`gardenTiles`](#kit-gardenTiles) · [`glint`](#kit-glint) · [`glow`](#kit-glow) · [`grid`](#kit-grid) · [`inFront`](#kit-inFront) · [`island`](#kit-island) · [`keeper`](#kit-keeper) · [`layer`](#kit-layer) · [`layoutPrompt`](#kit-layoutPrompt) · [`light`](#kit-light) · [`outlined`](#kit-outlined) · [`paintCastItem`](#kit-paintCastItem) · [`parallaxOffset`](#kit-parallaxOffset) · [`phenomena`](#kit-phenomena) · [`placePrompt`](#kit-placePrompt) · [`random`](#kit-random) · [`screenFacing`](#kit-screenFacing) · [`sky`](#kit-sky) · [`stamp`](#kit-stamp) · [`text`](#kit-text) · [`tileContour`](#kit-tileContour) · [`tower`](#kit-tower) · [`twinkle`](#kit-twinkle) · [`walkerFrame`](#kit-walkerFrame) · [`weatherRanges`](#kit-weatherRanges) · [`weatherState`](#kit-weatherState)

## [src/author/art.ts](../src/author/art.ts)

<a id="author-SpriteAsset"></a>

### `SpriteAsset`

来自 `project-ultra/author`

一份图像、若干可复用动作。由 createSpriteAsset 或 readSpriteAsset 校验并深冻结。

```ts
export interface SpriteAsset {
  readonly format: 'ultra.sprite/1';
  readonly width: number;
  readonly height: number;
  readonly pixels: string;
  readonly clips: SpriteClips;
  readonly credit?: string;
}
```

#### `pixels`

QOI 文件的标准 Base64 文本，无数据 URL 前缀。

#### `credit`

留在导出文件里的作者和许可证信息。

<a id="author-spriteLimits"></a>

### `spriteLimits`

来自 `project-ultra/author`

按单个可交换图集计算的上限。frames 包括所有标签引用的帧，encoded 单位是字符。

```ts
export const spriteLimits: Readonly<{
    side: 4096;
    pixels: number;
    encoded: number;
    tags: 64;
    frames: 2048;
    credit: 1024;
}>;
```

<a id="author-createSpriteAsset"></a>

### `createSpriteAsset`

来自 `project-ultra/author`

从一张 sRGB 位图和任意来源的 SpriteClips 构建可保存的图集。整个过程同步，不依赖画布。

```ts
export function createSpriteAsset(raster: Raster, clips: SpriteClips, credit?: string): SpriteAsset;
```

<a id="author-readSpriteAsset"></a>

### `readSpriteAsset`

来自 `project-ultra/author`

清洗未知数据并校验图像、裁切区域、标签与时间。已校验的不可变实例可在编辑历史之间安全共享。

```ts
export function readSpriteAsset(input: unknown): SpriteAsset;
```

<a id="author-spritePixels"></a>

### `spritePixels`

来自 `project-ultra/author`

解出新缓冲区。改动返回的像素不会影响原图、其他人物或撤销历史。

```ts
export function spritePixels(asset: SpriteAsset): Raster;
```

<a id="author-reviseSprite"></a>

### `reviseSprite`

来自 `project-ultra/author`

编辑动画或署名时沿用已经校验的原始像素，跳过重复的解码。传入 undefined 的 credit 可清空署名。

```ts
export function reviseSprite(asset: SpriteAsset, changes: Partial<Pick<SpriteAsset, 'clips' | 'credit'>>): SpriteAsset;
```

## [src/author/aseprite.ts](../src/author/aseprite.ts)

<a id="author-importAseprite"></a>

### `importAseprite`

来自 `project-ultra/author`

解析 JSON Array 或 JSON Hash，保留帧顺序、裁切信息、时长、标签方向与重复次数。

- 参数 `data`　Aseprite 导出的未旋转单图集元数据。没有标签时生成 default 循环。
- 参数 `cues`　按导出帧编号附加动画标记，例如在第 3 帧播放脚步。
- 参数 `limits`　处理用户文件时可先限定原始帧数、标签数和所有标签引用的总帧数。在展开重叠范围前执行。
- **返回值**　可直接传给 Animator 的片段字典。没有读取 meta.image 指向的文件。

```ts
export function importAseprite(data: unknown, cues?: Readonly<Record<number, string>>, limits?: {
    frames: number;
    tags: number;
}): SpriteClips;
```

## [src/author/cast.ts](../src/author/cast.ts)

<a id="author-ArtSource"></a>

### `ArtSource`

来自 `project-ultra/author`

图集的资源 ID 不随作者改名、角色退场或切换语言而改变。

```ts
export interface ArtSource {
  id: string;
  name: string;
  asset: SpriteAsset;
}
```

<a id="author-ArtBinding"></a>

### `ArtBinding`

来自 `project-ultra/author`

对象的默认姿势映射和定位。scale 为整数像素倍数，0 按目标区域适配。rate 为速度百分比。

```ts
export interface ArtBinding {
  source: string;
  scale?: number;
  dx?: number;
  dy?: number;
  rate?: number;
  walkCycle?: number;
  runCycle?: number;
  flip?: boolean;
  aliases?: Record<string, string>;
  routes?: ArtRoute[];
}
```

#### `walkCycle`

一整轮步行的逻辑像素数。正数改为按实际路程播放，0 或省略为计时播放。

#### `runCycle`

一整轮跑步的逻辑像素数。0 或省略沿用 walkCycle。

<a id="author-ArtBook"></a>

### `ArtBook`

来自 `project-ultra/author`

可跨作品携带的像素和绑定。一个图集可同时供多个角色使用，每个位置可以独立解绑。

```ts
export interface ArtBook {
  format: 'ultra.art/1';
  sources: ArtSource[];
  bindings: Record<string, ArtBinding>;
}
```

<a id="author-artLimits"></a>

### `artLimits`

来自 `project-ultra/author`

适用于一次单页导入。容量为转义后的 UTF-8 字节数，上限不含其他剧情数据。

```ts
export const artLimits: Readonly<{
    readonly sources: 96;
    readonly bindings: 384;
    readonly pixels: number;
    readonly bytes: number;
    readonly scale: readonly [
        0,
        16
    ];
    readonly dx: readonly [
        -384,
        384
    ];
    readonly dy: readonly [
        -216,
        216
    ];
    readonly rate: readonly [
        5,
        500
    ];
    readonly walkCycle: readonly [
        0,
        4096
    ];
    readonly runCycle: readonly [
        0,
        4096
    ];
}>;
```

<a id="author-copyBinding"></a>

### `copyBinding`

来自 `project-ultra/author`

复制一个已校验的绑定，包括所有可编辑的事件与标记，不与原对象共用引用。

```ts
export function copyBinding(before: Readonly<ArtBinding>): {
    source: string;
    scale?: number;
    dx?: number;
    dy?: number;
    rate?: number;
    walkCycle?: number;
    runCycle?: number;
    flip?: boolean;
    aliases?: Record<string, string>;
    routes?: ArtRoute[];
};
```

<a id="author-artBytes"></a>

### `artBytes`

来自 `project-ultra/author`

计算单页中美术配置的实际转义大小。编辑绑定或其他剧情时复用已验证图集的长度。

```ts
export function artBytes(book: ArtBook): number;
```

<a id="author-readArtBook"></a>

### `readArtBook`

来自 `project-ultra/author`

校验存档内的绑定、图集和引用。返回可编辑副本，图集本身保持不可变。

```ts
export function readArtBook(value: unknown): ArtBook;
```

## [src/author/catalogs.ts](../src/author/catalogs.ts)

<a id="author-checkCatalogs"></a>

### `checkCatalogs`

来自 `project-ultra/author`

对发行模板执行严格的全语种校验。库用户可按需依靠备选语言。

```ts
export function checkCatalogs(packs: Readonly<Record<string, Catalog>>, content: unknown, langs?: readonly string[], hasVoice?: (id: number) => boolean): string[];
```

## [src/author/fields.ts](../src/author/fields.ts)

<a id="author-assertInput"></a>

### `assertInput`

来自 `project-ultra/author`

校验失败时用字段路径抛出 RangeError，并向 TypeScript 传递已知的窄化条件。

```ts
export function assertInput(ok: unknown, key: string): asserts ok;
```

<a id="author-inputObject"></a>

### `inputObject`

来自 `project-ultra/author`

读取 JSON 对象，排除数组与空值。保留原引用供调用方逐字段复制。

```ts
export function inputObject(value: unknown, key: string): Record<string, unknown>;
```

<a id="author-inputChoice"></a>

### `inputChoice`

来自 `project-ultra/author`

读取指定字符串选项，保留字面量类型。

```ts
export function inputChoice<T extends string>(list: readonly T[], value: unknown, key: string): T;
```

<a id="author-inputInteger"></a>

### `inputInteger`

来自 `project-ultra/author`

校验闭区间内的安全整数，不转换字符串、不作四舍五入。

```ts
export function inputInteger(value: unknown, bounds: readonly [
    number,
    number
], key: string): number;
```

## [src/author/index.ts](../src/author/index.ts)

<a id="author-CheckOptions"></a>

### `CheckOptions`

来自 `project-ultra/author`

校验开关。不要求自定义宿主使用标准界面或提供所有语言。

```ts
export interface CheckOptions {
  languages?: readonly string[];
  catalogs?: Readonly<Record<string, Catalog>>;
  hasScene?: (id: string) => boolean;
  hasVoice?: (id: number) => boolean;
  simulate?: number;
  player?: boolean;
}
```

#### `languages`

项目需要完整覆盖的语言，首项为基准。省略时只检查翻译键能否找到。

#### `catalogs`

额外的主题、插件、网站语言包。

#### `hasScene`

用于识别过场 ID 的函数。不要在此启动播放。

#### `hasVoice`

可选声库查询。检查剧情分支、行内标签、各语言译文及复数形式，不播放声音。

#### `simulate`

在每波用静止输入试跑的最长秒数，默认 0。只对可信的脚本运行。

#### `player`

默认播放器的训练入口需要至少一个遭遇。多列与分页布局不限定三人。

<a id="author-ProjectReport"></a>

### `ProjectReport`

来自 `project-ultra/author`

汇总所有可定位的问题。脚本通过校验后仍需测试依赖玩家输入的条件分支。

```ts
export interface ProjectReport {
  valid: boolean;
  issues: readonly string[];
  rooms: number;
  encounters: number;
  waves: number;
  lines: number;
  simulated: number;
}
```

<a id="author-validateProject"></a>

### `validateProject`

来自 `project-ultra/author`

发布前检查房间、剧情分支、队友引用、翻译、过场、波次和检查点。

- 参数 `project`　包含所有引用的数据。会创建独立 Game 和 Encounter。
- 参数 `options`　默认允许缺少翻译的语言通过项目备选词典显示。
- **返回值**　带有内容路径的诊断和覆盖数量。

```ts
export function validateProject(project: Project, options?: CheckOptions): ProjectReport;
```

<a id="author-assertProject"></a>

### `assertProject`

来自 `project-ultra/author`

供构建脚本直接调用。出错时一次报告所有可达问题。

```ts
export function assertProject(project: Project, options?: CheckOptions): ProjectReport;
```

## [src/author/png/index.ts](../src/author/png/index.ts)

<a id="author-decodePng"></a>

### `decodePng`

来自 `project-ultra/author`

解码静态 PNG，包括索引色、低位灰度、透明色与 Adam7。

以 sRGB 解释样本，不套用外部色彩配置。拒绝 16 位和 APNG，避免静默降精度或丢帧。

```ts
export function decodePng(bytes: Uint8Array): Promise<Raster>;
```

<a id="author-encodePng"></a>

### `encodePng`

来自 `project-ultra/author`

输出 8 位静态 RGBA PNG。保留完全透明像素的 RGB；不收录来源文件的文本和路径。

```ts
export function encodePng({ width, height, data, colorspace, }: Raster): Promise<Uint8Array<ArrayBuffer>>;
```

## [src/author/qoi.ts](../src/author/qoi.ts)

<a id="author-Raster"></a>

### `Raster`

来自 `project-ultra/author`

未预乘、按行存储的 RGBA 像素，可直接传入 ImageData 或交给 Node.js 工具。

```ts
export interface Raster {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8Array | Uint8ClampedArray;
  readonly colorspace?: 0 | 1;
}
```

#### `colorspace`

0 表示 sRGB 与线性 alpha，1 表示全线性。缺省为 0。

<a id="author-encodeQoi"></a>

### `encodeQoi`

来自 `project-ultra/author`

无损编码 RGBA。保留透明像素的色彩。最大图像为 16,777,216 像素。

```ts
export function encodeQoi(image: Raster): Uint8Array;
```

<a id="author-decodeQoi"></a>

### `decodeQoi`

来自 `project-ultra/author`

严格读取一张 QOI，超预算、截断、越界重复、尾随数据都在导入阶段报告。

- 参数 `bytes`　包含文件头和结束标记的字节视图，支持非零偏移。
- 参数 `limit`　允许的最大像素数。默认与硬上限均为 16,777,216。

```ts
export function decodeQoi(bytes: Uint8Array, limit?: number): Raster;
```

## [src/author/review.ts](../src/author/review.ts)

<a id="author-ReviewOptions"></a>

### `ReviewOptions`

来自 `project-ultra/author`

回放校验环境。扩展由调用者指定，输入文件不含可执行代码。

```ts
export interface ReviewOptions {
  extensions?: readonly Plugin[];
  onContact?: (frame: number, contact: Readonly<Contact>) => void;
}
```

#### `extensions`

本次校验明确启用的可信插件，退出或回调抛错都会释放。

#### `onContact`

同步接收接触快照。帧号从 1 开始，可传给 WaveRun.replay 定位到接触刚发生后的画面。

<a id="author-WaveReview"></a>

### `WaveReview`

来自 `project-ultra/author`

验收记录。短片段也可能摘要相符，检查无伤示范时还应检查 complete。

```ts
export interface WaveReview {
  tape: WaveTape;
  actual: WaveMark;
  complete: boolean;
  verified: boolean;
  contacts: Partial<Record<Contact['kind'], number>>;
}
```

#### `tape`

校验并清理过的原始输入与预期结果。

#### `actual`

在本地项目中实测的结束摘要。

#### `complete`

从头播放到波次自然结束，包括擦弹减时。

#### `verified`

执行的帧数和结束摘要均与录像相符。

#### `contacts`

每类接触的实际次数。未出现的事件不占键。

<a id="author-reviewWave"></a>

### `reviewWave`

来自 `project-ultra/author`

在独立练习中完整回放，供作者在测试或打包时检查关卡改动。

- 参数 `project`　本地可信的脚本与遭遇定义。
- 参数 `data`　由 WaveRun.tape 导出的对象。回放只提供动作，格式无效会抛出 RangeError。
- 参数 `options`　可逐帧收集受击、擦弹等接触。回调出错时中止验收并将异常交还调用者。
同步执行最多五分钟的模拟帧。界面播放长片段时请分批执行 WaveRun.step。

```ts
export function reviewWave(project: Project, data: unknown, options?: ReviewOptions): WaveReview;
```

## [src/author/routes.ts](../src/author/routes.ts)

<a id="author-ArtOutput"></a>

### `ArtOutput`

来自 `project-ultra/author`

每次进入同名标记时交给宿主处理的消息。

```ts
export interface ArtOutput {
  cue: string;
  signal: string;
}
```

<a id="author-ArtRoute"></a>

### `ArtRoute`

来自 `project-ultra/author`

从一个外部输入转到一段动作。默认只走一个周期，follow 可保留原标签的循环和后继。

```ts
export interface ArtRoute {
  input: string;
  clip: string;
  follow?: boolean;
  stance?: string | null;
  until?: string;
  outputs?: ArtOutput[];
}
```

#### `stance`

动作获准开始时切换常态。省略则保留，null 恢复默认；作用域结束时自动清除。

#### `until`

在下一次收到此输入时中止，尚未进入的帧不会产生输出。

<a id="author-routeLimits"></a>

### `routeLimits`

来自 `project-ultra/author`

单个使用位置可接收的输入数、每次输入的输出数与各名字的最大 UTF-16 长度。

```ts
export const routeLimits: Readonly<{
    readonly routes: 16;
    readonly outputs: 8;
    readonly length: 80;
}>;
```

## [src/author/transcript.ts](../src/author/transcript.ts)

<a id="author-TranscriptEntry"></a>

### `TranscriptEntry`

来自 `project-ultra/author`

用语言、词条、复数类别三项定位。原文保留所有控制标记，便于精确比较。

```ts
export interface TranscriptEntry {
  locale: string;
  key: string;
  form?: Intl.LDMLPluralRule;
  raw: string;
  plain: string;
}
```

#### `plain`

作为逐字对白播放时的可读模板。普通菜单项仍以 raw 为准。

<a id="author-transcript"></a>

### `transcript`

来自 `project-ultra/author`

按词典中的实际记录导出静态文案，保留每个复数形式。不会混入备用语种或临时覆盖。

- 参数 `tr`　播放器或独立工具使用的词典。
- 参数 `locales`　待核对的语种，默认当前语种。规范化后去重，无效语种抛出 TranslationIssue。
- **返回值**　只含字符串的快照。未引用的词条也保留，无法推断哪些分支可达。

```ts
export function transcript(tr: I18n, locales?: readonly string[]): TranscriptEntry[];
```

## [src/author/transfer.ts](../src/author/transfer.ts)

<a id="author-TransferOptions"></a>

### `TransferOptions`

来自 `project-ultra/author`

只有调用者可以指定目标及扩展。文件不参与选择代码。

```ts
export interface TransferOptions {
  encounter?: string;
  wave?: number;
  sourceExtensions?: readonly Plugin[];
  targetExtensions?: readonly Plugin[];
  idleFrames?: number;
}
```

#### `encounter`

目标遭遇。省略时沿用来源的编号。

#### `wave`

接收波次的零基序号。

#### `sourceExtensions`

只为校验原始输入安装的可信扩展。

#### `targetExtensions`

只在实录时安装的目标扩展。

#### `idleFrames`

目标场较长时，最多补多少帧的松键输入。默认 0。未完成的源片段一律不补帧。

<a id="author-WaveTransfer"></a>

### `WaveTransfer`

来自 `project-ultra/author`

原摘要不符时只报告源场结果，不执行目标场。

```ts
export interface WaveTransfer {
  source: WaveReview;
  tape?: WaveTape;
}
```

#### `tape`

目标场实际接受的输入和新摘要。这里的命中与擦弹可能不同。

<a id="author-transferWave"></a>

### `transferWave`

来自 `project-ultra/author`

验证一份原始练习，再把已知按键与指针依序送入另一个全新的练习场。

不复制接触事件、增益和无伤判定。目标提前结束时截断输入，目标尚未结束时允许保留短片段。
- 参数 `source`　产生原始记录的本地工程。
- 参数 `input`　传给 reviewWave 的数据。
- 参数 `target`　目标工程，不会修改运行中的游戏。
- 参数 `options`　目标波次、可信扩展和可选的空闲输入预算。

```ts
export function transferWave(source: Project, input: unknown, target: Project, options?: TransferOptions): WaveTransfer;
```

## [src/author/translation.ts](../src/author/translation.ts)

<a id="author-TranslationFile"></a>

### `TranslationFile`

来自 `project-ultra/author`

特定项目的一份独立翻译，不包含脚本、字体、设置或游戏进度。

```ts
export interface TranslationFile {
  format: 'ultra.locale/1';
  project: string;
  locale: string;
  messages: Dictionary;
}
```

<a id="author-TranslationIssue"></a>

### `TranslationIssue`

来自 `project-ultra/author`

供宿主翻译的错误类型。key 表示有问题的词条或文件字段。

```ts
export class TranslationIssue extends RangeError {
  readonly reason: 'format' | 'project' | 'locale' | 'missing' | 'unknown' | 'text' | 'tags';
  readonly key: string;
  constructor(reason: TranslationIssue['reason'], key: string);
}
```

<a id="author-exportTranslation"></a>

### `exportTranslation`

来自 `project-ultra/author`

导出已注册词典的副本。使用实际登记的标记，不会把其他语言的备用词条写入文件。

```ts
export function exportTranslation(project: string, tr: I18n, tag?: string): TranslationFile;
```

<a id="author-readTranslation"></a>

### `readTranslation`

来自 `project-ultra/author`

在切换界面之前校验项目、语言、键、变量、逐字标签与复数分支，返回一份新对象。

- 参数 `reference`　原始项目导出的一份完整语言包。
- 参数 `data`　JSON.parse 后的数据，允许更改 locale 并改变复数形式的数量。
- **异常**　TranslationIssue 文件不兼容或译文损坏。失败时不改变任何已生效的词典。

```ts
export function readTranslation(reference: TranslationFile, data: unknown): TranslationFile;
```

## [src/chart/aim.ts](../src/chart/aim.ts)

签名中使用的本地类型

```ts
export type Aim = {
    x: number;
    y: number;
    angle: number;
    mirror: boolean;
};
```

<a id="chart-Impact"></a>

### `Impact`

来自 `project-ultra/chart`

触发一刻的母弹位置与行进方向。angle 使用弧度。

```ts
export interface Impact extends Point {
  id: number;
  angle: number;
}
```

## [src/chart/backing.ts](../src/chart/backing.ts)

<a id="chart-brushes"></a>

### `brushes`

来自 `project-ultra/chart`

八格画笔，顺序与创作页一致。依次为普通、移动、静止、回复、TP、空。

```ts
export const brushes: readonly [
    "o",
    "b",
    "a",
    "+",
    "*",
    "."
];
```

<a id="chart-backingBounds"></a>

### `backingBounds`

来自 `project-ultra/chart`

发射速度、拍长、基础伤害和框体倾斜角的整数边界。

```ts
export const backingBounds: {
    readonly speed: readonly [
        80,
        300
    ];
    readonly beat: readonly [
        300,
        1250
    ];
    readonly damage: readonly [
        1,
        25
    ];
    readonly tilt: readonly [
        0,
        15
    ];
};
```

<a id="chart-WaveBacking"></a>

### `WaveBacking`

来自 `project-ultra/chart`

八列从左到右播放。每列用八个字符记录弹道。举盾模式从上方开始顺时针排列。

```ts
export interface WaveBacking {
  names?: Record<string, string>;
  mode: SoulMode;
  speed: number;
  beat: number;
  damage: number;
  tilt: number;
  columns: string[];
}
```

#### `names`

整波分享时保留的本地化波名。仅影响目录和文字，不改变物理或回放。

<a id="chart-waveNameLimit"></a>

### `waveNameLimit`

来自 `project-ultra/chart`

按 UTF-16 码元限制单个波名，便于与网页输入的 maxLength 一致。

```ts
export const waveNameLimit = 48;
```

<a id="chart-readBacking"></a>

### `readBacking`

来自 `project-ultra/chart`

仅复制波次设置。传入完整的乐谱也不包含图集、轨道或剧本信息。

```ts
export function readBacking(value: unknown): WaveBacking;
```

## [src/chart/events.ts](../src/chart/events.ts)

<a id="chart-Played"></a>

### `Played`

来自 `project-ultra/chart`

实际执行结果。部分弹体或变形被拒绝时为 partial。

```ts
export type Played = 'applied' | 'blocked' | 'partial';
```

<a id="chart-ChartEvent"></a>

### `ChartEvent`

来自 `project-ultra/chart`

user:pier.cue 请求和 user:pier.cued 通知的内容。只有通知含 result。

```ts
export interface ChartEvent {
  arena: Arena;
  actor?: string;
  source?: number;
  wave?: number;
  part: number;
  origin?: number;
  impact?: Impact;
  cue: Cue;
  result?: Played;
}
```

#### `actor`

轨道所属角色的稳定标识和当时在战斗中的槽位。

#### `part`

本组编号从零开始。origin 为触发本次反应的母弹编号。

#### `impact`

反应发生时的碰撞坐标与朝向。按值传递，监听器不会改写母弹或其他待发轨。

## [src/chart/file.ts](../src/chart/file.ts)

<a id="chart-ChartFile"></a>

### `ChartFile`

来自 `project-ultra/chart`

不包含剧本其他部分的独立时间轴。保留所用图集的全部标签、帧注记和署名。

```ts
export interface ChartFile {
  format: 'ultra.chart/1';
  chart: Chart;
  sources: ArtSource[];
  backing?: WaveBacking;
}
```

#### `backing`

可选择随轨道附上初始模式和格子。只拼接轨道时不改变目标波次的设置。

<a id="chart-shareChart"></a>

### `shareChart`

来自 `project-ultra/chart`

校验时间轴并收集引用到的资源。没有使用图集时可以不提供原画库。第三个参数用于另存整波。

```ts
export function shareChart(chart: Chart, art?: ArtBook, backing?: WaveBacking): ChartFile;
```

<a id="chart-readChartFile"></a>

### `readChartFile`

来自 `project-ultra/chart`

读取 JSON.parse 的结果，检查版本、触发链、预算、资源与动作。拒绝多余的图集。

```ts
export function readChartFile(raw: unknown): ChartFile;
```

<a id="chart-mergeCharts"></a>

### `mergeCharts`

来自 `project-ultra/chart`

合并时间轴。子轨仍相对各自的触发时刻，重名的轨道与引用一起改名。保留目标的节拍开关。

- 参数 `base`　目标时间轴，轨道次序保持不变。
- 参数 `incoming`　待加入的时间轴。需要先将图集标识映射到同一份原画库。
- 参数 `at`　首轨的基准偏移，单位为毫秒。
- **返回值**　独立副本。超出总时长、署名或发射预算时抛出 RangeError。

```ts
export function mergeCharts(base: Chart, incoming: Chart, at?: number): Chart;
```

## [src/chart/image.ts](../src/chart/image.ts)

<a id="chart-Picture"></a>

### `Picture`

来自 `project-ultra/chart`

相对判定框等比适配后再乘缩放。朝向只影响图像，不能用来改变实际撞击和擦弹范围。

```ts
export interface Picture {
  source: string;
  clip: string;
  fit?: (typeof pictureFits)[number];
  turn: (typeof orientations)[number];
  draw: (typeof blends)[number];
  scale: number;
  rate: number;
}
```

#### `fit`

frame 保留画格，contain 按整段可见并集等比缩放，stretch 分别对齐两轴。

<a id="chart-pictureOf"></a>

### `pictureOf`

来自 `project-ultra/chart`

查询实际弹体的造型。未绑定图集时返回 undefined。

```ts
export function pictureOf(b: Bullet): Readonly<Picture> | undefined;
```

## [src/chart/listen.ts](../src/chart/listen.ts)

<a id="chart-ChartStages"></a>

### `ChartStages`

来自 `project-ultra/chart`

before 可以取消或调整本次动作。after 只报告进入执行阶段的动作。

```ts
export interface ChartStages {
  before: ChartEvent & {
      result?: never;
  };
  after: ChartEvent & {
      result: Played;
  };
}
```

<a id="chart-onCue"></a>

### `onCue`

来自 `project-ultra/chart`

订阅任意轨道请求或执行结果。过滤、优先级、概率、冷却与普通作用域事件相同。

- 参数 `scope`　使用战斗或弹幕的作用域即可随它释放。
- 参数 `stage`　before 对应 user:pier.cue，after 对应 user:pier.cued。
- 参数 `run`　同步回调。before 修改当前的 data.cue，不会影响下一次重复。
- 参数 `options`　用 target 指定轨道 ID。用 when 筛选演员、波次或其他条件。
- **返回值**　提前取消订阅的函数。

```ts
export function onCue<K extends keyof ChartStages>(scope: GameScope, stage: K, run: (e: Signal<ChartStages[K]>) => void, options?: Omit<Listen<ChartStages[K]>, 'scope'>): import("../engine/index.ts").Cancel;
```

## [src/chart/model.ts](../src/chart/model.ts)

签名中使用的本地类型

```ts
type Params<T> = Record<keyof T, number>;
```

<a id="chart-controls"></a>

### `controls`

来自 `project-ultra/chart`

内置心形控制模式。轨道可随接触、定时或其他插件改变控制方式。

```ts
export const controls: readonly [
    "free",
    "gravity",
    "shot",
    "dash",
    "rail",
    "light",
    "guard"
];
```

<a id="chart-soundKeys"></a>

### `soundKeys`

来自 `project-ultra/chart`

标记轨可传出的音效键。宿主订阅完成事件后自行播放。

```ts
export const soundKeys: readonly [
    "none",
    "bellHigh",
    "bellLow",
    "magic",
    "freeze",
    "chest",
    "pulse",
    "notice",
    "step",
    "chuckle",
    "projector",
    "shutter",
    "filmBreak",
    "railway",
    "jump",
    "door",
    "evade"
];
```

<a id="chart-Source"></a>

### `Source`

来自 `project-ultra/chart`

只监听同一攻击者的一条发射轨。每颗母弹只触发此动作一次，limit 是全波上限。

```ts
export interface Source extends Params<typeof conditionKeys> {
  from: string;
  on: (typeof causes)[number];
  consume: boolean;
}
```

<a id="chart-Schedule"></a>

### `Schedule`

来自 `project-ultra/chart`

所有轨道的标识、标题和触发计划。at 用毫秒，chance 用整数百分比。

```ts
export interface Schedule extends Params<typeof timeKeys> {
  id: string;
  title: string;
  enabled: boolean;
  when?: Source;
}
```

#### `when`

没有来源时 at 从本角色开火前的延迟结束后起算。有来源时 at 表示收到事件后再等多久。

<a id="chart-Fire"></a>

### `Fire`

来自 `project-ultra/chart`

每组从固定位置或移动的起点发射。end 在末组抵达，step 是每组额外旋转角。

```ts
export interface Fire extends Schedule, Params<typeof fireKeys> {
  kind: 'fire';
  anchor: (typeof anchors)[number];
  aim: (typeof aims)[number];
  end?: Params<typeof focusKeys>;
  shape: (typeof shapes)[number];
  rule: HitRule;
  paint: (typeof paints)[number];
  image?: Picture;
  persistent: boolean;
  outside: boolean;
  graze: boolean;
}
```

#### `persistent`

保留穿透的弹体，供激光与旋转障碍物使用。

<a id="chart-Frame"></a>

### `Frame`

来自 `project-ultra/chart`

轮廓边数为 0 时恢复矩形。移动、缩放、旋转与轮廓在同一物理场里插值。

```ts
export interface Frame extends Schedule, Params<typeof frameKeys> {
  kind: 'frame';
}
```

<a id="chart-Heart"></a>

### `Heart`

来自 `project-ultra/chart`

切换控制方式，进入重力模式时还可以设置方向和初速度。

```ts
export interface Heart extends Schedule, Params<typeof heartKeys> {
  kind: 'heart';
  mode: SoulMode;
  pull: Pull;
}
```

<a id="chart-Mark"></a>

### `Mark`

来自 `project-ultra/chart`

在选定的模拟步触发插件、可选声音和一条战斗信号。

```ts
export interface Mark extends Schedule {
  kind: 'mark';
  sound: (typeof soundKeys)[number];
  send?: {
      channel: Channel;
      write: Write;
  };
}
```

<a id="chart-Cue"></a>

### `Cue`

来自 `project-ultra/chart`

一次发射、边界变形、切换控制方式或传出剧情标记。

```ts
export type Cue = Fire | Frame | Heart | Mark;
```

<a id="chart-CueKind"></a>

### `CueKind`

来自 `project-ultra/chart`

newCue 接受的轨道种类。

```ts
export type CueKind = Cue['kind'];
```

<a id="chart-Chart"></a>

### `Chart`

来自 `project-ultra/chart`

时间轴的可交换表示。duration 用毫秒。多个敌人可以共用一份数据，执行状态相互独立。

```ts
export interface Chart {
  credit?: string;
  grid: boolean;
  duration: number;
  cues: Cue[];
}
```

#### `credit`

可选署名或许可。跟随时间轴分享，不参与回放输入的匹配。

#### `grid`

可选的八拍格与时间轴并行。开启时，整波时长取两者较长者。

<a id="chart-createChart"></a>

### `createChart`

来自 `project-ultra/chart`

创建没有轨道的时间轴，默认六秒。grid 留给宿主决定是否同时演奏节拍轨。

```ts
export const createChart: (duration?: number) => Chart;
```

<a id="chart-newCue"></a>

### `newCue`

来自 `project-ultra/chart`

用现有列表中尚未使用的标识创建一条轨道。调用方自行修改并插入列表。

```ts
export function newCue<K extends CueKind>(kind: K, rows: readonly Cue[], at?: number): Extract<Cue, {
    kind: K;
}>;
```

## [src/chart/painter.ts](../src/chart/painter.ts)

<a id="chart-inkForShots"></a>

### `inkForShots`

来自 `project-ultra/chart`

用原画库给发射轨安装可释放的造型插件，缺少图像时保留默认形状。

```ts
export function inkForShots(book: ArtBook): Plugin;
```

## [src/chart/read.ts](../src/chart/read.ts)

<a id="chart-budget"></a>

### `budget`

来自 `project-ultra/chart`

按每条来源的最大触发数估算。编辑器可在应用前显示实际超限的对象。

```ts
export function budget(cues: readonly Cue[]): {
    shots: number;
    events: number;
};
```

<a id="chart-readChart"></a>

### `readChart`

来自 `project-ultra/chart`

从外部数据构建独立副本。检查字段、循环引用、触发上限和同一波内的最大发射数。失败时用字段路径抛出 RangeError。

```ts
export function readChart(raw: unknown, path?: string): Chart;
```

## [src/chart/runtime.ts](../src/chart/runtime.ts)

<a id="chart-ChartOptions"></a>

### `ChartOptions`

来自 `project-ultra/chart`

合奏时由领奏决定空间和能力，所有人仍有各自的子弹、时钟与标记。

```ts
export interface ChartOptions {
  damage: number;
  round: number;
  actor?: string;
  wave?: number;
  mirror?: boolean;
  lead?: boolean;
}
```

<a id="chart-chartPattern"></a>

### `chartPattern`

来自 `project-ultra/chart`

即使复用同一个 Pattern，多次试跑和多个发射来源也不会共享执行进度。

```ts
export function chartPattern(input: Chart, options: ChartOptions): Pattern;
```

## [src/chart/signals.ts](../src/chart/signals.ts)

<a id="chart-channels"></a>

### `channels`

来自 `project-ultra/chart`

标记轨与一幕剧场共用的可选通道名。自定义信号也可直接按轨道标识分派。

```ts
export const channels: readonly [
    "A",
    "B",
    "C",
    "D",
    "E",
    "F",
    "G",
    "H",
    "I",
    "J",
    "K",
    "L",
    "M",
    "N",
    "O",
    "P"
];
```

<a id="chart-writes"></a>

### `writes`

来自 `project-ultra/chart`

标记携带的三种开关操作。

```ts
export const writes: readonly [
    "on",
    "off",
    "toggle"
];
```

<a id="chart-Channel"></a>

### `Channel`

来自 `project-ultra/chart`

标记传出的通道标识。

```ts
export type Channel = (typeof channels)[number];
```

<a id="chart-Write"></a>

### `Write`

来自 `project-ultra/chart`

打开、关闭或反转。读取标记本身没有副作用。

```ts
export type Write = (typeof writes)[number];
```

## [src/engine/allotment.ts](../src/engine/allotment.ts)

<a id="engine-Quota"></a>

### `Quota`

来自 `project-ultra`

同一 id 的柜台共享销量和上限。出售给店主默认不会增加可购量。

```ts
export interface Quota {
  readonly id: string;
  readonly max: number;
  readonly returns?: boolean;
}
```

#### `returns`

回售补货，最多补到初始数量。

<a id="engine-Sold"></a>

### `Sold`

来自 `project-ultra`

存档中的销量记录。旧档缺省时全部可售。

```ts
export interface Sold {
  id: string;
  count: number;
}
```

## [src/engine/animation.ts](../src/engine/animation.ts)

<a id="engine-KeyPose"></a>

### `KeyPose`

来自 `project-ultra`

单个关键姿势。值可以是图集帧号、姿势名或任意自定义数据。

```ts
export interface KeyPose<T> {
  value: T;
  duration: number;
  ease?: Keyframe[2];
  cue?: string;
}
```

#### `ease`

数值姿势到下一帧的过渡，默认线性。离散帧仍按 duration 切换。

#### `cue`

进入此帧时只触发一次，例如脚步或击打。

<a id="engine-Clip"></a>

### `Clip`

来自 `project-ultra`

片段默认只播放一次并保持末帧，next 可以自动衔接待机或收招。

```ts
export interface Clip<T> {
  frames: readonly KeyPose<T>[];
  repeat?: number | 'loop';
  pingPong?: boolean;
  next?: string;
}
```

<a id="engine-AnimationCursor"></a>

### `AnimationCursor`

来自 `project-ultra`

可保存的动画游标，不包含图像或回调函数。

```ts
export interface AnimationCursor {
  name: string;
  step: number;
  elapsed: number;
  cycles: number;
  done: boolean;
  entering: boolean;
  queued?: string;
}
```

<a id="engine-Marker"></a>

### `Marker`

来自 `project-ultra`

动画进入带标记的关键帧时产生的信号。at 是该标记在本次更新内的相对秒数。

```ts
export interface Marker {
  clip: string;
  frame: number;
  cue: string;
  at: number;
}
```

<a id="engine-CycleCue"></a>

### `CycleCue`

来自 `project-ultra`

循环采样区间跨过的帧标记。turn 是此处首次被跨过的总圈数，count 合并同一位置的多次经过。

```ts
export interface CycleCue {
  clip: string;
  frame: number;
  cue: string;
  turn: number;
  count: number;
}
```

<a id="engine-Animator"></a>

### `Animator`

来自 `project-ultra`

每个角色各自持有动画状态。以帧时长推进，低帧率跨越多个标记也不会漏发。

```ts
export class Animator<T> {
  constructor(clips: Readonly<Record<string, Clip<T>>>, initial: string);
  cycleCues(name: string, from: number | undefined, to: number): CycleCue[];
  get name(): string;
  get frame(): number;
  get value(): T;
  get remaining(): number;
  get next(): T;
  get weight(): number;
  get done(): boolean;
  get progress(): number;
  sample(name: string, seconds: number): T;
  play(name: string, restart?: boolean): void;
  queue(name: string): void;
  update(dt: number): Marker[];
  save(): AnimationCursor;
  restore(state: unknown): boolean;
}
```

#### `constructor`

创建并校验动画字典，拒绝无效持续时间和无法衔接的片段。

#### `cycleCues`

按完整周期数查询 (from, to] 经过的标记。传 undefined 表示从第一次落地的第 0 帧开始。

使用帧时长和往返顺序。将片段视为循环，不跟随 next，不改动游标。按首次经过顺序返回。
即使一次跨过很多圈，输出也不会超过一个周期所含的标记数。

#### `name`

当前片段 ID。

#### `frame`

当前帧在原片段里的下标。

#### `value`

当前图像、姿势名或自定义值。

#### `remaining`

当前帧剩余秒数。停在末帧时返回 Infinity。

#### `next`

下一个真实播放值，考虑往返、重复、排队和片段衔接。

#### `weight`

当前帧到下一帧的缓动比例，适用于位置、角度、透明度等。

#### `done`

当前片段是否已结束且没有后继。

#### `progress`

当前帧内进度，范围 0 至 1。

#### `sample`

按绝对时间只读采样一个片段，可用于多人共享图集、暂停和倒带。

- 参数 `name`　片段 ID。
- 参数 `seconds`　从片段开始计算的秒数。负数取首帧，有限次数播完后取末帧。
- **返回值**　当前帧的值。此方法不发送标记、不改变游标，也不沿 next 跨片段播放。

#### `play`

立即切换。连续设置相同的状态不会每帧重启动画。

#### `queue`

在本次循环结束时切换到指定片段，即使当前是无限循环。

#### `update`

推进时钟。返回本次经过的标记，不在动画内部播放声音或改动游戏状态。

#### `save`

记录进度，支持在相邻两帧之间保存。

#### `restore`

校验动画游标，非法输入不会覆盖当前状态。

<a id="engine-Keyframe"></a>

### `Keyframe`

来自 `project-ultra`

数值关键帧，ease 作用于从该帧至下一帧的片段。

```ts
export type Keyframe = readonly [
    at: number,
    value: number,
    ease?: 'linear' | 'hold' | 'in' | 'out' | 'smooth'
];
```

<a id="engine-easeValue"></a>

### `easeValue`

来自 `project-ultra`

将 0 到 1 的帧内进度按给定曲线映射到插值权重。

```ts
export function easeValue(t: number, ease?: Keyframe[2]): number;
```

<a id="engine-curve"></a>

### `curve`

来自 `project-ultra`

编译可任意采样的关键帧曲线。首尾固定，适合后坐力、镜头和过场。

```ts
export function curve(...keys: Keyframe[]): (time: number) => number;
```

## [src/engine/archive.ts](../src/engine/archive.ts)

<a id="engine-CheckpointStore"></a>

### `CheckpointStore`

来自 `project-ultra`

槽位从零开始。write 须原子替换一份 JSON，写失败应抛错并保留旧内容。

```ts
export interface CheckpointStore {
  readonly slots: number;
  selected?: () => number;
  read: (slot: number) => string | null;
  write: (slot: number, json: string) => void;
}
```

<a id="engine-CheckpointInfo"></a>

### `CheckpointInfo`

来自 `project-ultra`

游戏外壳和存档点展示的只读摘要。读取摘要不会迁移或切换当前进度。

```ts
export type CheckpointInfo = {
    slot: number;
    state: 'empty' | 'invalid' | 'unavailable';
} | {
    slot: number;
    state: 'ready';
    room: string;
    hp: readonly number[];
    gold: number;
    revision: number;
};
```

<a id="engine-CheckpointRequest"></a>

### `CheckpointRequest`

来自 `project-ultra`

允许改槽或取消。overwrite 只允许覆盖同作品、同版本或较低修订的存档。

```ts
export interface CheckpointRequest {
  readonly game: Game;
  readonly point: string;
  slot: number;
  overwrite: boolean;
}
```

<a id="engine-CheckpointResult"></a>

### `CheckpointResult`

来自 `project-ultra`

只有 saved 代表宿主完成写入。

```ts
export type CheckpointResult = 'saved' | 'busy' | 'cancelled' | 'unavailable' | 'invalid' | 'occupied' | 'failed';
```

<a id="engine-CheckpointEvents"></a>

### `CheckpointEvents`

来自 `project-ultra`

写入事件以存档点的 ID 为目标，也可用于自动保存或外部菜单。

```ts
export interface CheckpointEvents {
  'checkpoint:before': CheckpointRequest;
  'checkpoint:transfer': {
      readonly game: Game;
      readonly action: 'export' | 'import';
      readonly slot?: number;
  };
  'checkpoint:result': {
      game: Game;
      point: string;
      slot: number;
      result: CheckpointResult;
  };
}
```

#### `'checkpoint:before'`

建立快照之前可修改槽位或取消。

#### `'checkpoint:transfer'`

按 export 或 import 取消存档文件操作。导入在确认后派发，事件不携带文件内容。

#### `'checkpoint:result'`

一次写入的结果。记录结果时不附带整份玩家进度。

<a id="engine-Checkpoints"></a>

### `Checkpoints`

来自 `project-ultra`

由 game.checkpoints 访问。无宿主时保持离线，不会把内存副本误报为持久化成功。

```ts
export class Checkpoints {
  connect(store: CheckpointStore, owner?: Lifetime): import("./index.ts").Cancel;
  get count(): number;
  get selected(): number;
  inspect(slot?: number): CheckpointInfo;
  read(slot?: number): GameSave | undefined;
  load(slot?: number): boolean;
  save(point: string, slot?: number, overwrite?: boolean): CheckpointResult;
}
```

#### `connect`

在作用域内连接宿主。最近绑定的存储优先，释放后恢复上一个。

#### `count`

当前宿主提供的槽位数，未连接为 0。

#### `selected`

宿主选中的槽位。未指定默认为 0，选择器出错或越界时返回 -1。

#### `inspect`

检查头部和基本摘要。完整有效性仍由 Game.restore 验证。

#### `read`

独立读取，可交给 Player.restore 以同步播放器页面。

#### `load`

在两个模拟步之间载入。失败不会替换当前游戏。

#### `save`

捕获当下的可恢复进度并写入。默认只写空位，战斗中写入战前检查点。

## [src/engine/arena.ts](../src/engine/arena.ts)

<a id="engine-Arena"></a>

### `Arena`

来自 `project-ultra`

固定时间步的单轮模拟。重复运行同一脚本可使用同一个 seed。

```ts
export class Arena {
  readonly controls: ReturnType<typeof controllers>['controls'];
  readonly motion: ReturnType<typeof controllers>['motion'];
  readonly board: Board;
  readonly soul: Soul;
  readonly graze: Graze;
  readonly duration: number;
  readonly radius: number;
  volley(source: number): Readonly<Volley> | undefined;
  readonly scope: GameScope;
  readonly events: GameBus;
  constructor(options: ArenaOptions, parent?: GameScope);
  get box(): Box;
  get mode(): SoulMode;
  get bullets(): import("./arena.ts").Bullet[];
  get contacts(): Contact[];
  get recent(): readonly Readonly<Contact>[];
  get x(): number;
  set x(value: number);
  get y(): number;
  set y(value: number);
  get jumps(): number;
  get tp(): number;
  get emitted(): number;
  get time(): number;
  get globalTime(): number;
  get remaining(): number;
  get shield(): number;
  random(): number;
  setMode(mode: SoulMode): boolean;
  reshape(pose: Partial<BoardPose>, seconds?: number): boolean;
  morph(outline?: Outline, seconds?: number): boolean;
  emit(shot: Shot): import("./arena.ts").Bullet;
  get source(): number | undefined;
  within(emitter: Emitter, run: () => void, localTime?: number | undefined): void;
  finish(): void;
  update(dt: number, held: ReadonlySet<string>, target?: Point): {
      damage: number;
      tp: number;
  };
}
```

#### `controls`

变换按键和屏幕指针，先于内置技能的按键边沿检测。

#### `motion`

在内置运动后、连续碰撞前，按物理步变换局部位置。可支持传送带、风场与自定义控制器。

#### `volley`

指定攻击者最近一次发射动作。以模拟时间计时，不受绘制帧率影响。

#### `constructor`

创建一轮弹幕，可直接发射或在首个物理步由脚本发射。

#### `box`

未旋转的局部边界。

#### `mode`

当前灵魂模式。

#### `bullets`

仍在活动的弹体，按发射顺序排列。

#### `contacts`

最近一次 update 产生的事件，下次更新前有效。

#### `recent`

最近 24 次接触，供多步追帧后绘制余辉。声音只消费 contacts。

#### `x`

主角中心相对战场的逻辑位置。

#### `time`

已实际经过的秒数，不含擦弹缩短的时间。

#### `globalTime`

多敌人错开发射时，返回未扣除该层延迟的物理场总时间。

#### `remaining`

剩余时间比例。擦弹会提前结束波次，不会跳过中间的物理步骤。

#### `shield`

剩余无敌秒数。

#### `random`

获取本轮独立的伪随机数，范围为 [0, 1)。

#### `setMode`

波次中途改变灵魂能力。请求被拦截时返回 false。切换到重力后可用 soul.redirect 重新指定落脚边。

#### `reshape`

改变框的绝对位置、形状或旋转角，返回是否已接受。

#### `morph`

发起可拦截的轮廓渐变。顶点在单位矩形内，清空轮廓时恢复默认战斗框。返回是否已接受。

#### `emit`

按给定初始状态创建弹体，默认半径 5、伤害 1。

#### `source`

当前发射作用域的敌人索引，脚本独立运行时可以为空。

#### `within`

在本次同步发射内指定来源与默认目标，支持嵌套并在异常时还原。

#### `finish`

当前物理步结束后立即退出波次。可由剧情或全部目标被破坏等事件触发。

#### `update`

推进模拟，保留不足一个物理步的余量，按事件顺序处理命中。

- 参数 `dt`　宿主本帧经过的秒数。
- 参数 `held`　当前按住的动作集合。
- 参数 `target`　可选的屏幕指针目标。
- **返回值**　本次更新新增的总伤害和 TP。逐次命中、回血和擦弹请读取 contacts。

## [src/engine/arena/board.ts](../src/engine/arena/board.ts)

<a id="engine-BoardPose"></a>

### `BoardPose`

来自 `project-ultra`

动态战场。rotation 按局部中心顺时针旋转，单位为弧度。

```ts
export type BoardPose = Box & {
    rotation: number;
};
```

<a id="engine-Board"></a>

### `Board`

来自 `project-ultra`

维护框的平移、缩放和旋转。所有弹体都使用旋转前的坐标。

```ts
export class Board {
  constructor(box: Box, radius: number, rotation?: number, outline?: Outline);
  get current(): Readonly<BoardPose>;
  reshape(changes: Partial<BoardPose>, seconds?: number): void;
  get outline(): Outline | undefined;
  contains(p: Readonly<Point>, radius?: number): boolean;
  confine(point: Point): void;
  contact(horizontal: boolean): GravityContact | undefined;
  get morphing(): boolean;
  morph(outline?: Outline, seconds?: number): void;
  update(dt: number): void;
  local(point: Point): Point;
  screen(point: Point): Point;
}
```

#### `constructor`

从静态初始位置创建战场。

#### `current`

当前的碰撞边界和绕中心旋转角。

#### `reshape`

在 seconds 秒内平滑改变指定边界，可中途重设目标。省略时长则立即生效。

#### `outline`

旋转之前的实际像素轮廓，普通矩形不创建顶点数组。

#### `contains`

判断本地坐标的圆是否完全位于战斗框内。半径默认零，位置按圆心计算。

#### `confine`

约束灵魂中心。按碰撞半径向内留边，局部坐标就地修改。

#### `contact`

提供重力控制器需要的斜面截线。矩形沿用原有碰撞路径。

#### `morphing`

是否有尚未完成的轮廓渐变。

#### `morph`

在任意两种凸轮廓之间平滑变形，传入 undefined 恢复矩形。可中途切换、同时旋转和缩放。

#### `update`

每个物理步更新变形曲线。

#### `local`

将屏幕指针转为本地战场坐标。

#### `screen`

将局部弹心或灵魂位置映射到旋转后的画面，适合叠加演出或文字。

## [src/engine/arena/bonuses.ts](../src/engine/arena/bonuses.ts)

<a id="engine-GrazeBonus"></a>

### `GrazeBonus`

来自 `project-ultra`

数值为相对原值的增量。例如 0.2 表示增加 20%，-0.25 表示减少四分之一。

```ts
export interface GrazeBonus {
  reach?: number;
  tp?: number;
  time?: number;
}
```

#### `reach`

擦弹判定圆半径。伤害判定圆不随之改变。

#### `tp`

擦弹所得 TP，不影响格挡或拾取。

#### `time`

擦弹缩短敌方攻击时间的幅度。

<a id="engine-combineGraze"></a>

### `combineGraze`

来自 `project-ultra`

各项先相加，待生成本轮弹幕时才限制倍率，避免装备顺序改变结果。

```ts
export function combineGraze(...sources: readonly (GrazeBonus | undefined)[]): Required<GrazeBonus>;
```

## [src/engine/arena/bounce.ts](../src/engine/arena/bounce.ts)

<a id="engine-BounceRules"></a>

### `BounceRules`

来自 `project-ultra`

橙色灵魂的抛物线参数。高度独立于移动平面，方向键仍能调整落点。

```ts
export interface BounceRules {
  duration?: number;
  height?: number;
  grace?: number;
  acceleration?: number;
}
```

#### `duration`

腾空秒数，默认 0.76。

#### `height`

轨迹最高点离地高度，默认 36 像素。

#### `grace`

落地后还能接上下一块踏板的秒数，默认 0.05。

#### `acceleration`

每次连跳增加的水平漂移速度，单位是每秒几个框宽，默认 0.045。

<a id="engine-Bounce"></a>

### `Bounce`

来自 `project-ultra`

仅踏板可以触发冲刺跳。错过下一块踏板后恢复冲刺，连跳惯性归零。

```ts
export class Bounce {
  readonly duration: number;
  readonly peak: number;
  readonly grace: number;
  constructor(rules?: BounceRules);
  get combo(): number;
  get active(): boolean;
  get landing(): boolean;
  get height(): number;
  launch(center?: number): boolean;
  reset(): void;
  step(actor: Point, box: Box, dt: number): boolean;
}
```

#### `combo`

目前连续触发的踏板数。

#### `active`

腾空时不再触发新的冲刺或踏板。

#### `landing`

落地这一拍允许继续起跳。

#### `height`

离开地面的实际高度。对照弹体的 altitude 区间进行判定。

#### `launch`

成功踩中踏板后进入下一段弧线。

#### `reset`

离开橙色形态时清除连跳。

#### `step`

返回是否接管本步的水平运动，落地判定至少保留一个物理步。

## [src/engine/arena/events.ts](../src/engine/arena/events.ts)

<a id="engine-ProjectileEvent"></a>

### `ProjectileEvent`

来自 `project-ultra`

同一个物理场中的活动弹体。id 不因弹体数组压缩而改变。

```ts
export interface ProjectileEvent {
  arena: Arena;
  bullet: Bullet;
}
```

<a id="engine-Removal"></a>

### `Removal`

来自 `project-ultra`

物理步中的移除原因。整波销毁时使用作用域释放，无需逐个弹体派发。

```ts
export type Removal = 'expired' | 'outside' | 'consumed' | 'removed' | 'fault';
```

<a id="engine-Volley"></a>

### `Volley`

来自 `project-ultra`

一位攻击者本波内的连续发射。多发同帧子弹只启动一次出手动作。

```ts
export interface Volley {
  source: number;
  start: number;
  index: number;
  count: number;
  first: string;
}
```

<a id="engine-ArenaEvents"></a>

### `ArenaEvents`

来自 `project-ultra`

before、overlap、mode、reshape 可取消。step 每个物理步一次，适合批量处理。

```ts
export interface ArenaEvents {
  'arena:create': {
      arena: Arena;
  };
  'arena:dispose': {
      arena: Arena;
  };
  'arena:volley': ProjectileEvent & {
      volley: Readonly<Volley>;
  };
  'arena:step': {
      arena: Arena;
      dt: number;
      held: ReadonlySet<string>;
  };
  'arena:mode': {
      arena: Arena;
      previous: SoulMode;
      mode: SoulMode;
  };
  'arena:reshape': {
      arena: Arena;
      pose: Partial<BoardPose>;
      seconds: number;
  };
  'arena:morph': {
      arena: Arena;
      outline?: Outline;
      seconds: number;
  };
  'arena:morphed': {
      arena: Arena;
      outline?: Outline;
  };
  'bullet:before': {
      arena: Arena;
      shot: Shot;
  };
  'bullet:spawn': ProjectileEvent;
  'bullet:tick': ProjectileEvent & {
      dt: number;
  };
  'bullet:overlap': ProjectileEvent & {
      dt: number;
      moving: boolean;
      distanceSquared: number;
  };
  'bullet:contact': ProjectileEvent & {
      contact: Contact;
  };
  'bullet:remove': ProjectileEvent & {
      reason: Removal;
  };
}
```

#### `'arena:create'`

弹幕场已创建。可安装本场的控制和运动规则。

#### `'arena:dispose'`

场地正在清理。应集中释放本场数据。

#### `'arena:volley'`

同一来源的一组发射刚开始。可用来触发敌人抬手和后坐。

#### `'arena:step'`

每个物理步运行弹幕脚本之前。适合批量处理。

#### `'arena:mode'`

切换心的控制模式之前。可替换 mode。

#### `'arena:reshape'`

战斗框准备变形。可改位置、尺寸、角度和过渡时长。

#### `'arena:morph'`

变换凸轮廓之前。可改写归一化顶点、持续时间或取消。

#### `'arena:morphed'`

轮廓已到达目标且灵魂已进入边界。被替换的轮廓不会发出此事件。

#### `'bullet:before'`

创建弹体之前。修改 shot 影响本次发射。

#### `'bullet:spawn'`

弹体实例已创建。可为单发安装独立行为。

#### `'bullet:tick'`

显式监听后，每个活动弹体自身更新之前触发。

#### `'bullet:overlap'`

预判进入判定区域。可略过本次接触检查，不代表已经命中。

#### `'bullet:contact'`

物理接触已确认。检查命中、擦弹、格挡或拾取等种类。

#### `'bullet:remove'`

单发弹体即将移除。整场释放时请使用场地作用域。

## [src/engine/arena/graze.ts](../src/engine/arena/graze.ts)

<a id="engine-Graze"></a>

### `Graze`

来自 `project-ultra`

一轮弹幕的擦弹计分器。碰撞、无敌、画面和音频都无需依赖显示的整数 TP。

```ts
export class Graze {
  readonly scale: Readonly<{
      reach: number;
      tp: number;
      time: number;
  }>;
  readonly radius: number;
  readonly whileImmune: boolean;
  count: number;
  saved: number;
  constructor(options: ArenaOptions);
  get tp(): number;
  intensity(time: number): number;
  award(amount: number): void;
  near(b: Bullet, time: number, dt: number): number | undefined;
}
```

#### `scale`

已应用全队和本轮设置的三个倍率。

#### `count`

首次擦过的弹体数。只在这个值变化时播放擦弹音。

#### `saved`

本轮累计缩短的实际秒数。

#### `constructor`

参数继承波次默认值，单个弹体可覆盖。

#### `tp`

包含擦弹和格挡的整点收益。未满一点的余额不会丢失。

#### `intensity`

危险擦身时先亮闪，持续接近时保留半亮描边。

#### `award`

计入格挡等主动防御的 TP，不触发擦弹音。

#### `near`

结算一个物理步。返回首次近擦的收益，重复近擦时返回 undefined。

## [src/engine/arena/model.ts](../src/engine/arena/model.ts)

<a id="engine-Point"></a>

### `Point`

来自 `project-ultra`

灵魂中心、弹心或指针的坐标。

```ts
export type Point = {
    x: number;
    y: number;
};
```

<a id="engine-Box"></a>

### `Box`

来自 `project-ultra`

旋转前的战斗框内边界。

```ts
export type Box = Readonly<{
    left: number;
    right: number;
    top: number;
    bottom: number;
}>;
```

<a id="engine-Pattern"></a>

### `Pattern`

来自 `project-ultra`

物理步开始时执行。首次调用时 arena.time 为零。

```ts
export type Pattern = (arena: Arena, dt: number) => void;
```

<a id="engine-Emitter"></a>

### `Emitter`

来自 `project-ultra`

发射来源。子弹脚本与分裂弹默认继承原始索引和目标。

```ts
export interface Emitter {
  source?: number;
  target?: number | 'all';
  trace?: string;
}
```

#### `trace`

作者的来源标记，例如谱面格子或发射器 ID。分裂弹与接触记录继承此值，可显式覆盖。

<a id="engine-HitRule"></a>

### `HitRule`

来自 `project-ultra`

判定规则。moving 只伤害正在移动的灵魂，still 只伤害静止灵魂。

```ts
export type HitRule = 'always' | 'moving' | 'still' | 'heal' | 'tp' | 'decoration';
```

<a id="engine-HitShape"></a>

### `HitShape`

来自 `project-ultra`

不指定形状时使用半径为 radius 的圆。胶囊 length 是两端圆心距离。

```ts
export type HitShape = {
    type: 'capsule';
    length: number;
} | {
    type: 'rect';
    width: number;
    height: number;
};
```

<a id="engine-Shot"></a>

### `Shot`

来自 `project-ultra`

波次发射参数。运动、碰撞、绘制键与事件互相独立。

```ts
export type Shot = Point & Emitter & {
    durability?: number;
    dash?: 'break' | 'parry' | 'bounce';
    altitude?: readonly [
        min: number,
        max: number
    ];
    blocks?: number | false;
    exposure?: number;
    dx: number;
    dy: number;
    ax?: number;
    ay?: number;
    radius?: number;
    damage?: number;
    reward?: number;
    kind?: string;
    brush?: string;
    shape?: HitShape;
    angle?: number;
    spin?: number;
    turn?: number;
    warning?: number;
    lifetime?: number;
    rule?: HitRule;
    persistent?: boolean;
    keepOutside?: boolean;
    invincibility?: number;
    graze?: number | false;
    bonus?: number;
    tick?: (bullet: Bullet, arena: Arena, dt: number) => void;
    onEvent?: (event: Contact, bullet: Bullet, arena: Arena) => void;
};
```

<a id="engine-Bullet"></a>

### `Bullet`

来自 `project-ultra`

活动弹体。id 在本轮内单调递增，活动列表压缩不改变它。

```ts
export type Bullet = Shot & Required<Pick<Shot, 'ax' | 'ay' | 'angle' | 'spin' | 'turn' | 'warning' | 'lifetime' | 'rule' | 'radius' | 'damage' | 'kind'>> & {
    id: number;
    age: number;
    grazed: boolean;
    alive: boolean;
    extent: number;
    lit: number;
    rebound: number;
};
```

<a id="engine-Contact"></a>

### `Contact`

来自 `project-ultra`

一次碰撞信号，x、y 是弹体所在的局部位置。

```ts
export type Contact = Point & Emitter & {
    kind: 'graze' | 'hit' | 'heal' | 'break' | 'guard' | 'perfect' | 'parry' | 'bounce' | 'purify' | 'pickup';
    id: number;
    soulX: number;
    soulY: number;
    time: number;
    amount: number;
};
```

<a id="engine-GrazeRules"></a>

### `GrazeRules`

来自 `project-ultra`

初次擦过之外的奖励。持续收益按实际接触时长累积到整点后再交给战斗。

```ts
export interface GrazeRules {
  sustain?: number;
  bonus?: number;
  protectTail?: number;
  whileImmune?: boolean;
}
```

#### `sustain`

持续擦过每秒所得为初次 TP 的多少倍。默认 0。

#### `bonus`

初次擦过缩短的波次秒数，持续近擦按 sustain 比例结算。

#### `protectTail`

保留的收尾秒数，不允许擦弹跳过这一段。默认三分之一秒。

#### `whileImmune`

是否允许受击后的无敌期继续擦弹。

<a id="engine-continuousGraze"></a>

### `continuousGraze`

来自 `project-ultra`

经典持续擦弹规则。示例关卡使用，旧版单次奖励只需省略 grazeRules。

```ts
export const continuousGraze: Readonly<GrazeRules>;
```

<a id="engine-SoulMode"></a>

### `SoulMode`

来自 `project-ultra`

自由移动、重力、射击、盾牌、轨道、冲刺和净化。

```ts
export type SoulMode = 'free' | 'gravity' | 'shot' | 'guard' | 'rail' | 'dash' | 'light';
```

<a id="engine-Pull"></a>

### `Pull`

来自 `project-ultra`

重力指向。

```ts
export type Pull = 'up' | 'down' | 'left' | 'right';
```

<a id="engine-RailMap"></a>

### `RailMap`

来自 `project-ultra`

紫色轨道路网。点位为战斗框内归一化坐标，边为双向节点下标对。

```ts
export interface RailMap {
  nodes: readonly Point[];
  edges: readonly (readonly [
      number,
      number
  ])[];
  start?: number;
}
```

<a id="engine-Platform"></a>

### `Platform`

来自 `project-ultra`

单向平台的表面中心，长度沿与重力垂直的方向计算。

```ts
export interface Platform extends Point {
  id: string;
  length: number;
  pull?: Pull;
  offset?: (time: number, box: Box) => Point | undefined;
  drop?: boolean;
}
```

#### `pull`

仅在重力指向这一侧时提供支撑。默认向下。

#### `offset`

相对初始中心的位置偏移。返回 undefined 时平台暂时消失。

#### `drop`

默认可以按重力方向穿过平台。

<a id="engine-ArenaOptions"></a>

### `ArenaOptions`

来自 `project-ultra`

单轮配置。速度以像素每秒计，重力以像素每二次方秒计。

```ts
export interface ArenaOptions {
  faults?: 'strict' | 'isolate';
  box: Box;
  duration: number;
  rotation?: number;
  outline?: import('./outline.ts').Outline;
  pattern?: Pattern;
  controls?: Transform<ArenaInput, Arena>;
  motion?: Transform<Point, SoulMotion>;
  mode?: SoulMode;
  rails?: RailMap;
  lanes?: number;
  pull?: Pull;
  guardSides?: 4 | 8;
  dashControl?: 'repeat' | 'release';
  bounce?: BounceRules;
  start?: Point;
  speed?: number;
  radius?: number;
  invincibility?: number;
  grazeRadius?: number;
  grazeBonus?: import('./bonuses.ts').GrazeBonus;
  grazeTP?: number;
  grazeRules?: GrazeRules;
  gravity?: number;
  jumpSpeed?: number;
  platforms?: readonly Platform[];
  jumpWindow?: number;
  shortHop?: boolean;
  capacity?: number;
  seed?: number;
}
```

#### `faults`

独立验证默认抛出脚本异常；游戏场景默认隔离失败弹体并记录诊断。

#### `outline`

归一化凸轮廓。未指定时使用矩形。旋转、指针、画面、碰撞共用此边界。

#### `controls`

先变换输入，可颠倒方向或重新映射按键。合击时由主框提供。

#### `motion`

在每个碰撞步中修正或替换内置灵魂运动的结果。合击时由主框提供。

#### `rails`

未配置路网时使用若干条可自由切换的横向轨道。

#### `dashControl`

repeat 按住重复冲刺，release 松开时按蓄力持续时间决定冲刺距离。

#### `bounce`

冲刺触发踏板后，使用独立的垂直高度绕开低障碍。

#### `grazeRadius`

加在受击圆外的额外擦弹距离，默认 10。

#### `grazeBonus`

设置本波的增减量，与队员加成相加。

#### `jumpWindow`

允许提前输入跳跃、离开平台后补跳的秒数。默认不启用。

#### `shortHop`

松开跳跃键时提早收势。

#### `capacity`

活动弹体上限。超出会报告脚本错误，默认 16384。

#### `seed`

可复现的局部随机数种子。

## [src/engine/arena/motion.ts](../src/engine/arena/motion.ts)

<a id="engine-ArenaInput"></a>

### `ArenaInput`

来自 `project-ultra`

当前控制输入。target 是屏幕坐标，传给物理步时自动换算成旋转框内的局部坐标。

```ts
export interface ArenaInput {
  held: ReadonlySet<string>;
  target?: Readonly<Point>;
}
```

<a id="engine-SoulMotion"></a>

### `SoulMotion`

来自 `project-ultra`

移动前的场内坐标与环境。dt 为本物理步的秒数。target 已转为局部坐标。

```ts
export interface SoulMotion extends ArenaInput {
  arena: Arena;
  box: Readonly<BoardPose>;
  from: Readonly<Point>;
  dt: number;
}
```

## [src/engine/arena/outline.ts](../src/engine/arena/outline.ts)

<a id="engine-Outline"></a>

### `Outline`

来自 `project-ultra`

依次沿边给出的 3 至 64 个顶点。坐标范围为 [0,1]，不重复首点。省略时为整个矩形。

```ts
export type Outline = readonly Readonly<Point>[];
```

<a id="engine-regularOutline"></a>

### `regularOutline`

来自 `project-ultra`

内接正多边形。默认从正上方开始，4 表示菱形，32 或 48 适合圆形舞台。

```ts
export function regularOutline(sides?: number, angle?: number): Outline;
```

## [src/engine/arena/powers.ts](../src/engine/arena/powers.ts)

<a id="engine-Round"></a>

### `Round`

来自 `project-ultra`

射击模式发出的友方弹。记录上一步的位置以进行连续碰撞。

```ts
export interface Round extends Point {
  previousX: number;
  power: number;
  radius: number;
  spent: boolean;
}
```

<a id="engine-Powers"></a>

### `Powers`

来自 `project-ultra`

管理主动技能的充能、按键时机和冷却。切换形态时丢弃旧形态的积蓄。

```ts
export class Powers {
  readonly bounce: Bounce;
  readonly hasPads: boolean;
  readonly rounds: Round[];
  readonly sides: 4 | 8;
  guard: number;
  heldFor: number;
  activations: number;
  cooldown: number;
  charge: number;
  light: number;
  readonly dashControl: 'repeat' | 'release';
  constructor(sides?: 4 | 8, control?: 'repeat' | 'release', spring?: BounceRules);
  get dashing(): boolean;
  get momentum(): number;
  get recovery(): number;
  reset(): void;
  sample(confirm: boolean): void;
  launch(center?: number): boolean;
  step(mode: SoulMode, actor: Point, box: Box, dt: number, dx: number, dy: number): void;
}
```

#### `bounce`

踏板连跳的高度、惯性和落地窗口。

#### `guard`

盾牌指向的弧度。

#### `heldFor`

本次换向后经过的秒数。

#### `activations`

冲刺、射击和发光的次数。

#### `constructor`

盾牌可选四向或八向。

#### `dashing`

当前是否处于突进的有效时间窗内。

#### `momentum`

冲刺还剩多少动量。蓄力模式在刚出手时弹反得到更多 TP。

#### `recovery`

本次技能的冷却进度。

#### `reset`

清空瞬态，避免上一形态的子弹或输入误触发下一形态。

#### `sample`

宿主采样，即使更新耗时小于物理步也保留短按。

#### `launch`

冲刺或连跳落地时触发踏板，清空本次冲刺的冷却和蓄力。

#### `step`

推进射击、照明、格挡与冲刺。橙色形态的横向基准随框宽动态调整。

## [src/engine/arena/rail.ts](../src/engine/arena/rail.ts)

<a id="engine-Rails"></a>

### `Rails`

来自 `project-ultra`

轨道控制器。横线模式允许左右平移，路网模式只在节点处改变路线。

```ts
export class Rails {
  readonly lanes: number;
  readonly map?: RailMap;
  constructor(map?: RailMap, lanes?: number);
  point(box: Box, i: number, r: number): Point;
  enter(actor: Point, box: Box, r: number): void;
  step(actor: Point, box: Box, r: number, dx: number, dy: number, distance: number, pointer?: Point): void;
}
```

#### `constructor`

检查归一化路网，过滤零长度边及越界的起点。

#### `point`

将节点或横向轨道编号换算成随边界变化的局部像素位置。

#### `enter`

切换到轨道模式时进入指定起点或中间轨道。

#### `step`

横轨模式按键边沿换轨，路网可逆向或保持移动到交点。

## [src/engine/arena/soul.ts](../src/engine/arena/soul.ts)

<a id="engine-Soul"></a>

### `Soul`

来自 `project-ultra`

灵魂运动控制器。输入边沿在短于一个物理步的帧之间仍会保留。

```ts
export class Soul {
  x: number;
  y: number;
  readonly radius: number;
  readonly speed: number;
  readonly powers: Powers;
  readonly rails: Rails;
  readonly gravity: Gravity;
  get jumps(): number;
  constructor(options: ArenaOptions, radius: number);
  get mode(): SoulMode;
  get pull(): Pull;
  change(mode: SoulMode, box: Box): void;
  redirect(pull: Pull, impulse?: number): void;
  sample(held: ReadonlySet<string>): void;
  confine({ left, right, top, bottom }: Box): void;
  move(box: Box & {
      rotation: number;
  }, dt: number, held: ReadonlySet<string>, target?: Point, contact?: GravityContact): void;
}
```

#### `jumps`

本轮实际起跳次数，改变重力方向不计入。

#### `constructor`

默认从战斗框中心出发，重力模式从对应的落脚边出发。

#### `change`

切换模式并清空旧技能状态。新模式保留坐标，固定形态会对齐各自的轨道。

#### `redirect`

重定向重力并赋予冲量，正值朝向新的落脚边。

#### `sample`

接收宿主当前的物理按键。

#### `confine`

将灵魂中心限制在当前战斗框中，保留半径和局部坐标系。

#### `move`

按屏幕方向移动。重力、轨道、冲刺模式的方向锁定至局部坐标轴。

## [src/engine/bindings.ts](../src/engine/bindings.ts)

<a id="engine-InputBindings"></a>

### `InputBindings`

来自 `project-ultra`

只覆盖列出的物理位置。null 暂时屏蔽该位置，不会屏蔽同一动作的其他来源。

```ts
export interface InputBindings {
  readonly keys?: Readonly<Record<string, string | null>>;
  readonly buttons?: Readonly<Record<number, string | null>>;
}
```

#### `keys`

KeyboardEvent.code，如 KeyZ。不使用随输入法变化的字符。

#### `buttons`

W3C 标准映射手柄的按钮下标，支持 0 到 63。

<a id="engine-InputDevice"></a>

### `InputDevice`

来自 `project-ultra`

最近一次有效的实体或触控操作来源。脚本发出的动作不改变玩家的输入提示。

```ts
export type InputDevice = 'keyboard' | 'gamepad' | 'touch';
```

<a id="engine-InputStroke"></a>

### `InputStroke`

来自 `project-ultra`

按下沿的物理位置，无输入字符、硬件标识或时间信息。未绑定的位置没有 action。

```ts
export type InputStroke = {
    readonly device: 'keyboard';
    readonly code: string;
    readonly action?: string;
} | {
    readonly device: 'gamepad';
    readonly button: number;
    readonly action?: string;
};
```

<a id="engine-defaultKeys"></a>

### `defaultKeys`

来自 `project-ultra`

标准键位。按同一操作的默认提示优先级排列。

```ts
export const defaultKeys: Readonly<Record<string, string>>;
```

<a id="engine-defaultButtons"></a>

### `defaultButtons`

来自 `project-ultra`

标准手柄按钮。左右摇杆与按钮分开，改变十字键不会改变摇杆。

```ts
export const defaultButtons: Readonly<Record<number, string>>;
```

## [src/engine/campaign.ts](../src/engine/campaign.ts)

<a id="engine-Product"></a>

### `Product`

来自 `project-ultra`

商品引用道具表或装备表，价格单位为金币。

```ts
export type Product = ({
    item: number;
} | {
    gear: number;
}) & {
    price: number;
    quota?: Quota;
};
```

<a id="engine-Shop"></a>

### `Shop`

来自 `project-ultra`

商品按 stock 的顺序展示。heal 是全队恢复的价格，省略则不提供服务。

```ts
export interface Shop {
  name: string;
  stock: readonly Product[];
  heal?: number;
}
```

<a id="engine-Reward"></a>

### `Reward`

来自 `project-ultra`

剧情奖励。count 为每种指定物品的发放数量，默认各一件。

```ts
export interface Reward {
  gold?: number;
  item?: number;
  gear?: number;
  count?: number;
  heal?: boolean;
}
```

<a id="engine-AwardOptions"></a>

### `AwardOptions`

来自 `project-ultra`

主动发奖的溢出策略。默认要求整批入账，无法重复的演出可选择把超额部分记为待领。

```ts
export interface AwardOptions {
  defer?: boolean;
}
```

<a id="engine-CampaignOptions"></a>

### `CampaignOptions`

来自 `project-ultra`

可选的经济系统配置。未配置时仍支持原有道具。

```ts
export interface CampaignOptions {
  inventory?: InventoryOptions;
  armorSlots?: 1 | 2;
  gold?: number;
  gear?: readonly Gear[];
  shops?: Readonly<Record<string, Shop>>;
}
```

#### `inventory`

随身物品容量、寄存栏和溢出处理。

#### `armorSlots`

同时可用的防具槽位数，默认 1。

<a id="engine-CampaignSave"></a>

### `CampaignSave`

来自 `project-ultra`

装备快照只记目录索引。攻击与防御由原始配置重新计算。

```ts
export interface CampaignSave {
  sold?: Sold[];
  itemIds?: string[];
  gearIds?: string[];
  storage?: number[];
  pending?: number[];
  gold: number;
  gear: number[];
  equipped: Loadout[];
}
```

#### `sold`

按限额编号保存销量。降额时超出的销量仍然保留，余量最低为零。

#### `itemIds`

编号与存档物品下标逐一对应，规则见 Item.id。

#### `gearIds`

对应装备库存与已穿戴槽位，规则见 Gear.id。

#### `storage`

和物品目录逐项对齐。旧版存档缺省时寄存栏为空。

#### `pending`

无法一次装下的剧情奖励。待领数量不参与使用、出售与穿戴。

<a id="engine-Campaign"></a>

### `Campaign`

来自 `project-ultra`

统一管理菜单操作。宿主只需提供当前商店和是否处于战斗中。

```ts
export abstract class Campaign {
  readonly party: Hero[];
  readonly bag: Item[];
  get stock(): ItemStock;
  readonly slots: readonly Slot[];
  get prices(): import("./index.ts").Pipeline<number, import("./transactions.ts").Quote>;
  abstract get shop(): Shop | undefined;
  itemIndex(id: string): number;
  gearIndex(id: string): number;
  get gold(): number;
  get gear(): readonly number[];
  get equipped(): readonly Readonly<CampaignSave['equipped'][number]>[];
  fits(hero: number, id: number, slot: Slot): boolean;
  outfit(hero: number, slot: Slot, id?: number): {
      attack: number;
      defense: number;
      grazeBonus: Required<import("./arena.ts").GrazeBonus>;
  } | undefined;
  equip(hero: number, gear: number, slot?: Slot): boolean;
  unequip(hero: number, slot: Slot): boolean;
  use(item: number, hero: number): boolean;
  stockLeft(stock: number): number | undefined;
  restock(id: string, count?: number | undefined): boolean;
  quote(kind: 'buy' | 'sell' | 'heal', stock?: number): number | undefined;
  buy(stockIndex: number, expected?: number): boolean;
  sell(stockIndex: number, place?: 'pocket' | 'storage', expected?: number): boolean;
  heal(expected?: number): boolean;
  previewExchange(value: Exchange): ExchangeReceipt | undefined;
  exchange(value: Exchange): boolean;
  award(reward: Reward, options?: AwardOptions): boolean;
}
```

#### `stock`

队伍物资，可预览领取、检查余量或手动存取。

#### `slots`

项目开启的装备槽位。

#### `prices`

注册动态报价。商店显示与玩家结算共用，回调应为纯函数。

#### `shop`

当前可交易的商店，探索和战斗时为空。

#### `itemIndex`

按稳定编号定位物品。未找到或目录未启用编号时返回 -1。

#### `gearIndex`

按稳定编号定位装备。未找到或目录未启用编号时返回 -1。

#### `gold`

钱包余额。

#### `gear`

未穿戴的装备数量，索引对应项目装备目录。

#### `equipped`

按队员顺序返回每个槽位的装备目录索引。

#### `fits`

某件装备是否适合角色和槽位，适合商店和换装界面的条件显示。

#### `outfit`

查看换装后属性。传入 undefined 可预览卸下该槽位的效果，无需持有对应物品。

#### `equip`

选择可用的空槽。都已占用时默认替换首槽，显式传入槽位可改穿第二件。

#### `unequip`

卸下指定槽位的装备，返回未穿戴库存。

#### `use`

在战斗外消耗一件道具治疗队员。满血时不扣除数量。

#### `stockLeft`

当前柜台指定行的剩余可购数。未限购为 Infinity，行号无效为 undefined。

#### `restock`

为一个共享编号补货，默认恢复全部售出量。受 campaign:before 控制。

#### `quote`

获取当前店铺的最终买价、回收价或恢复费用。无此商品或服务时返回 undefined。

#### `buy`

按当前商店的商品序号购买一件物品。

#### `sell`

出售一件物品或未穿戴装备。寄存物品可直接出售。expected 与当前报价不同时整单作废。

#### `heal`

使用当前商店的全队恢复服务。全员满血时不收费。

#### `previewExchange`

预览整笔交换的去向。资源、余量或目录编号不合法时返回 undefined。不会发出交易事件。

#### `exchange`

一次成交多项消耗和产物。可用来制作材料合成、钥匙换票或有代价的剧情分支。

- **返回值**　只有全部提交时返回 true。拦截、支付不足、容量变化和数值溢出都不会部分入账。

#### `award`

向当前队伍发放一份奖励。战斗中应在获胜剧本或返回世界后结算。

## [src/engine/checkpoint.ts](../src/engine/checkpoint.ts)

<a id="engine-GameSave"></a>

### `GameSave`

来自 `project-ultra`

完整进度。对话和战斗只写入可恢复的剧情检查点。

```ts
export interface GameSave {
  version: 1;
  project: string;
  revision: number;
  world: WorldSave;
  campaign: CampaignSave;
  hp: number[];
  items: number[];
  memory?: MemorySave;
  seed?: number;
  timers?: DelayedSignal[];
}
```

#### `revision`

已经执行的迁移步数。早期存档没有此字段，视为零。

<a id="engine-Migration"></a>

### `Migration`

来自 `project-ultra`

在副本上调整旧进度，按声明顺序逐步升级。数据可能受损，无法升级时抛错。

```ts
export type Migration = (save: GameSave) => void;
```

## [src/engine/choreography.ts](../src/engine/choreography.ts)

签名中使用的本地类型

```ts
type Initial<P> = Point & Partial<Pick<StageActor<P>, 'dir' | 'opacity' | 'pose'>>;
```

<a id="engine-Gesture"></a>

### `Gesture`

来自 `project-ultra`

一个镜头里的角色动作。省略 to 即原地停留，可以转头、换表情或起跳。

```ts
export interface Gesture<Pose = string> {
  duration: number;
  to?: Point;
  dir?: Direction;
  pose?: Pose;
  pace?: 'walk' | 'run' | 'slide';
  jump?: number;
  opacity?: number;
  emote?: string;
  ease?: Keyframe[2];
}
```

#### `jump`

最高离地高度，落点仍为 to。

#### `opacity`

片段结束时的不透明度。

#### `emote`

临时头顶符号，只在本段显示。

<a id="engine-StageActor"></a>

### `StageActor`

来自 `project-ultra`

按地面的 y 排遮挡，绘制时再减去 elevation，影子保留在原处。

```ts
export interface StageActor<Pose = string> extends Actor {
  pose?: Pose;
  elevation: number;
  opacity: number;
  emote?: string;
}
```

<a id="engine-ActorTrack"></a>

### `ActorTrack`

来自 `project-ultra`

角色走位轨道。允许跳播、倒放与任意刷新率，不影响地图碰撞或剧情存档。

传入 Cutscene 的 elapsed 即可独立播放多条轨道。位移自动计算朝向，也可以指定 dir 倒走。

```ts
export class ActorTrack<Pose = string> {
  readonly duration: number;
  constructor(start: Initial<Pose>, ...parts: Gesture<Pose>[]);
  sample(time: number): StageActor<Pose>;
}
```

#### `sample`

在给定秒数取样，越界时保持首帧或落地的结束姿势。

## [src/engine/combat.ts](../src/engine/combat.ts)

<a id="engine-Combat"></a>

### `Combat`

来自 `project-ultra`

先依次为存活队员选令，统一结算后由宿主驱动敌方弹幕。

战斗持续保留队员、敌人和背包的原始索引。外部应通过方法变更状态。

```ts
export class Combat {
  readonly i18n: I18n;
  readonly diagnostics: Diagnostics;
  get agents(): readonly EnemyAgent[];
  lastReport: readonly Text[];
  results: readonly ActionResult[];
  rejected?: Plan;
  aftermath: readonly BattleChange[];
  constructor(party: readonly Hero[], enemies: readonly Enemy[], items?: readonly Item[], tp?: number, i18n?: I18n, rules?: BattleRules, diagnostics?: Diagnostics);
  get fielded(): number[];
  get living(): number[];
  deploy(changes: Deployment, resume?: 'wave' | 'plan'): DeploymentResult | undefined;
  get phase(): CombatPhase;
  get party(): readonly Readonly<HeroState>[];
  get enemies(): readonly Readonly<EnemyState>[];
  get items(): readonly Readonly<Item>[];
  get plans(): readonly Plan[];
  get sequence(): readonly Plan[];
  get actor(): number;
  get round(): number;
  get tp(): number;
  get reservedTP(): number;
  adjustTP(amount: number): number;
  get darkness(): boolean;
  get defendTP(): number;
  get availableTP(): number;
  availableItem(index: number): number;
  offers(act: Act): boolean;
  actOption(target: number, index: number): {
      obstacle?: Readonly<import("./combat.ts").ActObstacle> | undefined;
      act: Act;
      locked: boolean;
      disabled: boolean;
  } | undefined;
  assistants(act: Act): number[];
  preview(command: Command): Plan | undefined;
  previewTurn(command?: Command, quality?: number | readonly number[]): import("./combat.ts").TurnForecast | undefined;
  canPlan(command: Command): boolean;
  plan(command: Command): boolean;
  undo(): boolean;
  resolve(quality?: number | readonly number[]): string[];
  affect(side: 'party' | 'enemy', target: number, status: BattleStatus): boolean;
  dispel(side: 'party' | 'enemy', target: number, id: string): boolean;
  respond(index: number, effect: Pick<ActEffect, 'damage' | 'mercy' | 'fatigue' | 'status' | 'dispel'>): boolean;
  pressure(index: number, amount: number): number;
  graze(amount?: number): void;
  hit(index: number, damage: number, source?: number): number;
  recover(index: number, amount: number): number;
  endWave(): void;
}
```

#### `diagnostics`

当前战斗的脚本诊断。Encounter 创建的战斗与其事件总线共享记录。

#### `agents`

原始索引不变的敌方实例，增援只在末尾追加。

#### `lastReport`

运行时解析的上轮消息，切换语言无需重新结算。

#### `results`

每条指令的实际结果，供演出和脚本读取。

#### `rejected`

最近一次失败的行动位置，新的成功结算会清空。

#### `aftermath`

上一波结束时的阶段、复苏和持续效果。

#### `constructor`

复制配置并建立独立战斗实例。

- 参数 `party`　按行动顺序排列的队员。
- 参数 `enemies`　初始敌人，生命必须大于零。
- 参数 `items`　初始道具列表。
- 参数 `tp`　初始 TP，取值为 0 至 100 的整数。
- 参数 `diagnostics`　选令时的脚本错误接收器。遭遇默认传入事件总线的诊断记录。
- **异常**　RangeError 任一阵营为空、数值越界或魔法混用了双方目标。

#### `fielded`

上场队员的稳定索引，包括可复苏的倒下者。

#### `living`

能行动和受击的在场队员索引。

#### `deploy`

纯结算模式下调整阵容。运行中的 Encounter 应使用 battle.lineup.request 协调事件与演出。

- 参数 `resume`　最后一名敌人刚离场时，可显式指定接替后的回合位置。
- **返回值**　有计划未结算、已经战败或已落幕时返回 undefined。无效请求抛错，原阵容不变。

#### `phase`

当前战斗阶段。

#### `party`

所有队员，含已倒下的成员。

#### `enemies`

所有敌人，含已离场的敌人。

#### `items`

背包总数量，包含已预定但还未消耗的道具。

#### `plans`

本轮已选指令，按玩家选择顺序排列。撤销始终从末尾移除。

#### `sequence`

按实际结算顺序查看本轮计划。若战斗提前结束，末尾行动不一定执行。

#### `actor`

当前需要选令的队员索引，无人待选时为 -1。

#### `round`

当前回合，从零开始。

#### `tp`

结算前的 TP 总量。

#### `reservedTP`

已预留而不可抽走的 TP。可用余额包含预计收入，不等于当前总量减去这一数值。

#### `adjustTP`

调整已到账的 TP。返回实际有符号变化量。保护所有计划和撤销路径，结算回调内部及战斗结束时不修改。

#### `darkness`

黑暗战会减少常规 TP 来源。供弹幕、训练器和界面共用。

#### `defendTP`

当前遭遇中一次防御能提供的 TP，未扣除溢出。

#### `availableTP`

按顺序扣除已选行动的预留，计入防御和固定补给。可直接用于后一名队员的选令。

#### `availableItem`

查询未被预定的道具数量。

- 参数 `index`　道具索引，越界时返回零。

#### `offers`

判断当前队员是否拥有这项行动，尚未考虑资源或队友能否配合。

#### `actOption`

按固定索引读取一项行动。隐藏项返回 undefined，locked 指条件未满足，disabled 还包括资源和队友不足。

#### `assistants`

解析需要配合的队友列表，未加入队伍的引用不会指向其他角色。

#### `preview`

不消耗资源地获取计划，包括需要的队友和 TP。

#### `previewTurn`

在副本上试算已选队列，按需追加当前队员的一个候选指令。未调用行动条件、行动、拒绝或受击脚本。

- 参数 `command`　省略时只计算已有队列。无效指令、非选令状态或结果取决于脚本时返回 undefined。
- 参数 `quality`　本次试算假设的攻击精度。可以传全队单值或按固定队员下标的列表，默认全部正中。

#### `canPlan`

检查当前队员能否选取指令，不改变状态。

- 参数 `command`　预选指令。饶恕允许提前选择，在实际执行时判断是否达到 100%。

#### `plan`

为当前队员选令并预留资源，成功后自动移至下一位存活成员。

- 参数 `command`　需要复制并加入队列的指令。
- **返回值**　指令无效或资源不足时返回 false。

#### `undo`

撤销最近一次选令并释放预留资源，无可撤销指令时返回 false。

#### `resolve`

队员依次行动，直至敌方全部离场或进入弹幕阶段。目标失效时跳过并保留资源。

- 参数 `quality`　普攻时机系数，限制在 0 到 1 之间，可传统一值或按队员索引提供。
- **返回值**　行动日志。非选令阶段或尚未选完时返回空数组，保留已有计划。

#### `affect`

弹幕后果，如诅咒、屏障或下一轮的虚弱。战斗结束或目标离场时返回 false。

#### `dispel`

由解谜、场景事件或插件移除单项状态。与 affect 共用单位索引，结束或离场后返回 false。

#### `respond`

弹反或解谜成功时将伤害、疲劳或饶恕反馈给发射者，同样受阶段锁约束。

#### `pressure`

供敌人干扰选令时使用。只有选令期有效，不会让队员倒下。

#### `graze`

弹幕期间擦弹增加 TP，总量上限为 100。

- 参数 `amount`　增益点数，须为非负整数。

#### `hit`

弹幕期间命中队员。防御减半向上取整，实际受伤默认获得 2 TP，全员倒下则失败。

- 参数 `index`　队员索引。
- 参数 `damage`　正整数原始伤害。无敌时间和命中频率由弹幕系统管理。
- **返回值**　实际扣除的生命，越界、已倒下或阶段无效时为零。

#### `recover`

接触回复弹时按目标人数恢复，可救起倒下的队员。

#### `endWave`

结束弹幕并取消防御状态，胜负已定时不会开启新回合。

## [src/engine/combat/agent.ts](../src/engine/combat/agent.ts)

<a id="engine-EnemyMove"></a>

### `EnemyMove`

来自 `project-ultra`

单个招式的候选条件、相对权重与冷却。cooldown 为再次可用前跳过的完整回合数。

```ts
export interface EnemyMove {
  id: string;
  when?: (ctx: EnemyTurn, observe?: MoveProbe) => boolean;
  weight?: number | ((ctx: EnemyTurn) => number);
  priority?: number;
  limit?: number;
  cooldown?: number;
  intent: Intent | ((ctx: EnemyTurn) => Intent | undefined);
}
```

#### `when`

同步判断。可选地通过 observe 记录真实读数，调试器无需重跑条件。

#### `priority`

非零权重候选中，只有最高优先级参与加权抽取。未指定时为 0。

#### `limit`

本次战斗可生成意图的次数。留空为不限，0 为禁用。

<a id="engine-EnemyAgent"></a>

### `EnemyAgent`

来自 `project-ultra`

稳定的敌方实例。名称和模板可以重复，id 在本场战斗中唯一，离场后仍可查询结果。

```ts
export class EnemyAgent {
  readonly combat: Combat;
  readonly index: number;
  readonly id: string;
  readonly memory: import("../index.ts").MemorySpace;
  readonly dice: Dice;
  constructor(combat: Combat, index: number, id: string, initial?: Readonly<import("./model.ts").EnemyState>);
  get state(): Readonly<import("./model.ts").EnemyState>;
  get active(): boolean;
  get pausedBy(): import("./model.ts").BattleStatus | undefined;
  get canAttack(): boolean;
  get lastMove(): string | undefined;
  cooldown(id: string): number;
  timesUsed(id: string): number;
  get lastDecision(): MoveDecision | undefined;
  choose(ctx: EnemyTurn, select?: (proposal: MoveDecision) => string | undefined): Intent | undefined;
}
```

#### `pausedBy`

暂停出手的首个状态，不影响 active、选敌、招募或该实例的事件作用域。

#### `canAttack`

是否在场并允许本次选招或继续发射。

#### `cooldown`

返回下一次可选该招式前还需跳过的轮数。

#### `timesUsed`

本实例在这场战斗中成功生成该招式意图的次数。

#### `lastDecision`

最近一次选招的只读记录。查询不会重新评估条件或推进随机流。

#### `choose`

每次只抽取一次。未生成意图时不计使用次数或冷却。

- 参数 `ctx`　本实例的回合上下文。
- 参数 `select`　可改选同层有效候选，返回空值取消本次出手。

## [src/engine/combat/deployment.ts](../src/engine/combat/deployment.ts)

<a id="engine-Rotation"></a>

### `Rotation`

来自 `project-ultra`

调入、暂离、追加新的参战者。新增角色必须有独立的稳定 ID，允许声明为候场。

```ts
export interface Rotation<T> {
  enter?: readonly MemberRef[];
  withdraw?: readonly MemberRef[];
  add?: readonly T[];
}
```

<a id="engine-Deployment"></a>

### `Deployment`

来自 `project-ultra`

一次原子换阵，同时调度敌我双方。参战中的临时队员不写入地图队伍。

```ts
export interface Deployment {
  party?: Rotation<Hero>;
  enemy?: Rotation<Enemy>;
}
```

<a id="engine-RosterDelta"></a>

### `RosterDelta`

来自 `project-ultra`

使用战斗内稳定索引记录实际变化，新增且立即上场的角色同时计入 added 和 entered。

```ts
export interface RosterDelta {
  entered: readonly number[];
  withdrawn: readonly number[];
  added: readonly number[];
}
```

<a id="engine-DeploymentResult"></a>

### `DeploymentResult`

来自 `project-ultra`

换阵成功时两方各自的增量。

```ts
export interface DeploymentResult {
  party: RosterDelta;
  enemy: RosterDelta;
}
```

## [src/engine/combat/description.ts](../src/engine/combat/description.ts)

<a id="engine-describeEffect"></a>

### `describeEffect`

来自 `project-ultra`

只描述效果。名称、消耗和库存由对应界面处理。

```ts
export function describeEffect(tr: I18n, e: Readonly<Effect>): string;
```

<a id="engine-describeItem"></a>

### `describeItem`

来自 `project-ultra`

与库存数量无关的消耗品说明。重要物品由作品给出说明。

```ts
export function describeItem(tr: I18n, s: Readonly<Item>, withHeal?: boolean): string;
```

## [src/engine/combat/forecast.ts](../src/engine/combat/forecast.ts)

<a id="engine-ForecastStep"></a>

### `ForecastStep`

来自 `project-ultra`

按结算顺序记录一次行动，不返回原始命令的可变参数。

```ts
export interface ForecastStep {
  readonly actor: number;
  readonly action: Command['kind'];
  readonly target: number;
  readonly cost: number;
  readonly gain: number;
  readonly blocked?: ActionResult['blocked'];
  readonly changes: readonly Readonly<BattleChange>[];
}
```

<a id="engine-TurnForecast"></a>

### `TurnForecast`

来自 `project-ultra`

本次输入及已经确认的指令全部执行后的战场。不包含还没选择的行动、敌方回合和回合末的持续结算。

```ts
export interface TurnForecast {
  readonly party: readonly {
      readonly hp: number;
      readonly defending: boolean;
      readonly statuses: readonly Readonly<BattleStatus>[];
  }[];
  readonly enemies: readonly {
      readonly hp: number;
      readonly mercy: number;
      readonly tired: boolean;
      readonly outcome?: Resolution;
      readonly statuses: readonly Readonly<BattleStatus>[];
  }[];
  readonly items: readonly number[];
  readonly tp: number;
  readonly won: boolean;
  readonly steps: readonly ForecastStep[];
}
```

## [src/engine/combat/model.ts](../src/engine/combat/model.ts)

<a id="engine-BattleRules"></a>

### `BattleRules`

来自 `project-ultra`

可按项目或遭遇指定的战斗规则。未指定时保持基础规则。

```ts
export interface BattleRules {
  darkness?: boolean;
  attackTP?: boolean | number;
  defendTP?: number;
  hitTP?: number;
  immediateTP?: boolean;
  defer?: readonly (readonly (Command['kind'] | 'pacify')[])[];
  timing?: AttackPattern;
  transition?: import('../encounter/transition.ts').WaveTransition;
  downTurns?: number;
}
```

#### `darkness`

黑暗战。默认防御给 2 TP，普攻奖励按准确度折算到 1 或 2。普通擦弹不产生收益。

#### `attackTP`

普攻命中时 true 按时机获得 2 到 6 TP，数字指定固定值。

#### `defendTP`

每次防御的固定收益，默认 16。

#### `hitTP`

受击后获得的 TP，默认 2。

#### `immediateTP`

允许后续队员使用同一轮防御和道具提供的 TP，默认开启。

#### `defer`

分批延后结算。未列出的种类最先，同组保持玩家的选令次序。魔法中的安抚可用 pacify 单独指定。

#### `timing`

同步推进队员的攻击条。省略时每个人独立开始计时。

#### `transition`

战斗框展开、收回的秒数。过场内没有弹幕判定。

#### `downTurns`

倒下后多少个敌方回合起身，零表示只能使用治疗。

<a id="engine-BattleStatus"></a>

### `BattleStatus`

来自 `project-ultra`

在敌方回合结束时结算。重复施加相同 id 会刷新数值与持续时间。

```ts
export interface BattleStatus {
  id: string;
  name: string;
  turns: number;
  sustain?: boolean;
  attack?: number;
  defense?: number;
  shield?: number;
  regen?: number;
  harmful?: boolean;
  seal?: 'spare' | 'pacify' | 'peace';
  awareness?: 'awake' | 'tired';
  pause?: boolean;
}
```

#### `sustain`

暂停持续时间的倒数，直至刷新或解除。每波恢复、持续伤害和护盾吸收仍然生效。

#### `regen`

每波结束治疗，负数表示持续伤害。

#### `harmful`

净化时移除此状态。

#### `seal`

暂停饶恕、安眠或两种离场方式。已有进度与疲惫不丢失，同名状态刷新或到期后重算。

#### `awareness`

在敌方生效。最后施加的清醒或疲惫覆盖自然疲惫，解除后还原。阶段限制始终优先。

#### `pause`

在敌方生效。跳过选招并暂停后续发射，场上已有弹体和原来的计时不受影响。

<a id="engine-Effect"></a>

### `Effect`

来自 `project-ultra`

法术效果。治疗自动指向友方。纯增益使用 ally 指定友方。

```ts
export interface Effect {
  damage?: number;
  heal?: number;
  mercy?: number;
  fatigue?: number;
  pacify?: boolean;
  freeze?: boolean;
  ally?: boolean;
  all?: boolean;
  dispel?: string;
  status?: Readonly<BattleStatus>;
  cleanse?: boolean;
  element?: string;
}
```

#### `dispel`

命中时移除目标上指定编号的状态，先移除再施加本次的新状态。

<a id="engine-ActEffect"></a>

### `ActEffect`

来自 `project-ultra`

行动可同时作用于敌人和全队。返回值会在提交前校验。

```ts
export interface ActEffect {
  mercy?: number;
  damage?: number;
  fatigue?: number;
  dispel?: string;
  status?: Readonly<BattleStatus>;
  boostParty?: Readonly<BattleStatus>;
  healParty?: number;
  message?: Text;
}
```

#### `dispel`

命中时移除目标上指定编号的状态，先移除再施加本次的新状态。

<a id="engine-Skill"></a>

### `Skill`

来自 `project-ultra`

角色的魔法配置，cost 表示所需 TP。

```ts
export type Skill = {
    name: string;
    cost: number;
    effect: Readonly<Effect>;
    hint?: string;
};
```

<a id="engine-Hero"></a>

### `Hero`

来自 `project-ultra`

队员配置。hp 为当前生命，省略 maxHp 时视为满血。

```ts
export type Hero = {
    reserve?: boolean;
    grazeBonus?: import('../arena/bonuses.ts').GrazeBonus;
    id?: string;
    name: string;
    hp: number;
    maxHp?: number;
    attack: number;
    defense?: number;
    skills: readonly Skill[];
};
```

<a id="engine-MemberRef"></a>

### `MemberRef`

来自 `project-ultra`

成员的稳定 ID 或队伍索引。

```ts
export type MemberRef = string | number;
```

<a id="engine-ActObstacle"></a>

### `ActObstacle`

来自 `project-ultra`

选择行动时被阻止的首要原因。队员使用稳定下标。顺序问题指延后结算的 TP 尚不可用。

```ts
export type ActObstacle = {
    readonly reason: 'condition' | 'missing' | 'sequence';
} | {
    readonly reason: 'reserve' | 'down' | 'busy';
    readonly helper: number;
} | {
    readonly reason: 'tp';
    readonly needed: number;
};
```

<a id="engine-ActContext"></a>

### `ActContext`

来自 `project-ultra`

行动结算上下文，round 从零开始。

```ts
export interface ActContext {
  readMemory?: (key: string, enemy?: number) => SaveValue | undefined;
  data?: SaveValue;
  target: number;
  round: number;
  actor: number;
  helpers: readonly number[];
  party: readonly Readonly<HeroState>[];
  enemies: readonly Readonly<EnemyState>[];
}
```

#### `readMemory`

读取本场战斗中一位敌人实例的记忆副本。默认读目标，未知键或索引返回 undefined。

Combat 会在条件与执行上下文中传入此函数。手写上下文和旧适配器可以省略。

#### `data`

当前指令携带的可序列化参数，例如小游戏成绩或先前选择的符号。

<a id="engine-ActCheck"></a>

### `ActCheck`

来自 `project-ultra`

行动条件只读选令和执行两次都能观察到的数据，不读取小游戏成绩或预订的帮手。

```ts
export type ActCheck = Readonly<Omit<ActContext, 'helpers' | 'data'>>;
```

<a id="engine-Act"></a>

### `Act`

来自 `project-ultra`

可编程行动。默认使用固定饶恕值，执行时可按当前角色和目标状态返回修正值。

```ts
export interface Act {
  id?: string;
  name: string;
  mercy: number;
  hint?: string;
  when?: (actor: Readonly<HeroState>, target: Readonly<EnemyState>, context: ActCheck) => boolean;
  lockedHint?: string;
  by?: MemberRef;
  helpers?: 'all' | readonly MemberRef[];
  cost?: number;
  perform?: (actor: Readonly<HeroState>, target: Readonly<EnemyState>, context: Readonly<ActContext>) => ActEffect;
}
```

#### `id`

同一敌人内唯一的稳定标识，供菜单前置事件、已执行的战报和决策规则引用。

#### `when`

无副作用的同步条件，预览与实际执行分别检查。执行时失效将跳过本次行动，保留资源。

#### `lockedHint`

条件未满足时，保留灰色选项并展示本提示。省略则隐藏该行，原有行动索引保持不变。

#### `by`

限定发起者。

#### `helpers`

合同行动预定队友的本轮指令，all 需要全员存活且空闲。

#### `cost`

预留的 TP，在实际行动时扣除。

<a id="engine-EnemyOpening"></a>

### `EnemyOpening`

来自 `project-ultra`

指定敌方实例登场时的进度，适合援军、战斗重逢和分阶段练习。未经过的事件不会补发。

```ts
export interface EnemyOpening {
  stage?: number;
  stageTurns?: number;
  hp?: number;
  mercy?: number;
  fatigue?: number;
}
```

#### `stage`

从 0 起算。等于门槛数时为末段。

#### `stageTurns`

在当前阶段已完成的回合数。必须小于本阶段时限。

#### `hp`

当前 HP 必须在本阶段下限与配置的满血值之间。

#### `mercy`

当前进度不能高于本阶段的饶恕上限。

#### `fatigue`

已积累的疲劳值。存在阶段锁时依旧无法安眠。

<a id="engine-Enemy"></a>

### `Enemy`

来自 `project-ultra`

敌人配置。每名敌人拥有独立的交互列表及饶恕增量。

```ts
export interface Enemy {
  reserve?: boolean;
  id?: string;
  tags?: readonly string[];
  seed?: number;
  setup?: (life: EnemyLife) => void | Cancel;
  brain?: EnemyStrategy;
  moves?: readonly EnemyMove[];
  recruit?: string;
  name: string;
  hp: number;
  defense?: number;
  acts: readonly Act[];
  spareGain?: number;
  openingStatuses?: readonly Readonly<BattleStatus>[];
  opening?: Readonly<EnemyOpening>;
  onRefuse?: Act['perform'];
  tiredAt?: number | false;
  fatigueLimit?: number;
  gates?: readonly PhaseGate[];
  react?: (attack: Readonly<Strike>) => Reaction | undefined;
}
```

#### `reserve`

候场中的敌人不选招、不占用屏幕位置，不计算胜负和招募。

#### `setup`

实例装配入口。临时效果应绑定 life.scope，离场时自动撤销。

#### `brain`

逐实例自定义策略，优先于 moves 和遭遇策略。

#### `recruit`

引用 Project.recruits 的物种 ID。省略则不参与招募。

#### `spareGain`

未满时尝试饶恕可获得的进度，默认 0。达到 100 后由下一次饶恕正式离场。

#### `openingStatuses`

入场时的增益与限制。候场者只在部署后开始计回合。

#### `opening`

仅设置此刻的数值。当前状态请用 openingStatuses 单独指定。

#### `onRefuse`

未满时的反应。与行动共享上下文、伤害和阶段规则。返回 mercy 会覆盖固定增量。

#### `tiredAt`

受击后进入疲惫的剩余生命比例。默认一半，false 禁用按血量疲惫。

#### `fatigueLimit`

通过行动累积的疲劳阈值，默认 100。

#### `gates`

当前阶段的生命下限和饶恕上限。每波结束最多解锁一层。

#### `react`

对普攻、技能或行动的伤害作出响应。

<a id="engine-PhaseGate"></a>

### `PhaseGate`

来自 `project-ultra`

每波至多跨一关。先结算持续效果，再检查最短回合和生命、饶恕、时限中的任意触发条件。

hp 严格递减且至少为 1，mercy 严格递增且至多为 99。回合数从进入此阶段起算。

```ts
export interface PhaseGate {
  hp: number;
  mercy: number;
  rounds?: number;
  name?: string;
  timeout?: number;
  dispel?: string;
  status?: Readonly<BattleStatus>;
}
```

#### `timeout`

达到此回合时即使两条路线都未达标也转阶段。不得小于 rounds，省略则不设时限。

#### `dispel`

跨越门槛后先解除指定状态，再施加新状态。新状态从下一波开始计时。

<a id="engine-PhaseCrossing"></a>

### `PhaseCrossing`

来自 `project-ultra`

跨越阶段时的不可变快照。三个判定独立保存，同回合同时达标时不丢失任何一种原因。

```ts
export interface PhaseCrossing {
  readonly previous: number;
  readonly phase: number;
  readonly turns: number;
  readonly hp: number;
  readonly mercy: number;
  readonly byHp: boolean;
  readonly byMercy: boolean;
  readonly byTimeout: boolean;
}
```

<a id="engine-Strike"></a>

### `Strike`

来自 `project-ultra`

受击前信息。power 已应用攻防，尚未应用护盾和阶段锁。

```ts
export interface Strike {
  target: Readonly<EnemyState>;
  attacker: Readonly<HeroState>;
  plan: Plan;
  quality: number;
  power: number;
  round: number;
  element?: string;
}
```

<a id="engine-Reaction"></a>

### `Reaction`

来自 `project-ultra`

闪避，或覆写本次实际伤害并提供战报。

```ts
export interface Reaction {
  dodge?: boolean;
  power?: number;
  message?: Text;
}
```

<a id="engine-Resolution"></a>

### `Resolution`

来自 `project-ultra`

记录离场原因，供剧情、战利品与招募判定。

```ts
export type Resolution = 'spared' | 'pacified' | 'frozen' | 'defeated';
```

<a id="engine-Item"></a>

### `Item`

来自 `project-ultra`

消耗品。战斗时支持群体治疗、复活限制、净化及 TP 回复。

```ts
export interface Item {
  id?: string;
  name: string;
  kind?: 'supply' | 'key' | 'material';
  pocketOnly?: boolean;
  hint?: string;
  count: number;
  heal: number;
  fieldHeal?: number;
  all?: boolean;
  reviveOnly?: boolean;
  cleanse?: boolean;
  tp?: number;
}
```

#### `id`

跨版本稳定编号。同一目录全有或全无，启用时存档可跟随重排。

#### `kind`

材料与消耗品共用容量，可交易和寄存。重要物品不占容量。材料与重要物品无法直接消耗。

#### `pocketOnly`

限定随身携带，不接受手动寄存或溢出转存。

#### `hint`

道具说明，支持

#### `heal`

战斗回复量。纯 TP、净化或仅地图使用的道具设为 0。

#### `fieldHeal`

探索时回复量。省略沿用 heal，显式 0 表示不能在地图上治疗。

<a id="engine-HeroState"></a>

### `HeroState`

来自 `project-ultra`

战斗中的队员，生命为零时跳过选令，可由治疗复活。

```ts
export type HeroState = Hero & {
    maxHp: number;
    defending: boolean;
    down: number;
    statuses: readonly BattleStatus[];
};
```

<a id="engine-EnemyState"></a>

### `EnemyState`

来自 `project-ultra`

战斗中的敌人，生命归零或被饶恕后离场。

```ts
export type EnemyState = Enemy & {
    maxHp: number;
    mercy: number;
    spared: boolean;
    outcome?: Resolution;
    fatigue: number;
    tired: boolean;
    exhausted?: boolean;
    stage: number;
    stageTurns: number;
    crossing?: PhaseCrossing;
    statuses: readonly BattleStatus[];
};
```

<a id="engine-Command"></a>

### `Command`

来自 `project-ultra`

所有索引从零开始。治疗目标为队员，其余目标为敌人，防御忽略目标。

index 分别指对应敌人的交互、当前角色的魔法或背包道具。

```ts
export type Command = {
    data?: SaveValue;
} & ({
    kind: 'attack' | 'spare' | 'defend';
    target: number;
} | {
    kind: 'act' | 'magic' | 'item';
    target: number;
    index: number;
});
```

<a id="engine-Plan"></a>

### `Plan`

来自 `project-ultra`

已选但尚未执行的行动，actor 是队员的固定位置。

```ts
export interface Plan {
  readonly actor: number;
  readonly command: Readonly<Command>;
  readonly helpers: readonly number[];
  readonly cost: number;
}
```

<a id="engine-BattleChange"></a>

### `BattleChange`

来自 `project-ultra`

单个目标上发生的效果。下标保持初始位置，amount 是非负变化量。

```ts
export interface BattleChange {
  side: 'party' | 'enemy';
  target: number;
  kind: 'damage' | 'miss' | 'dodge' | 'heal' | 'tired' | 'wake' | 'mercy' | 'status' | 'shield' | 'defend' | 'rise' | 'phase' | Resolution;
  amount: number;
  toggledSpare?: true;
}
```

#### `toggledSpare`

此次状态变更翻转了饶恕许可。用于命中前倒推显示，省略表示不变。

<a id="engine-ConditionChange"></a>

### `ConditionChange`

来自 `project-ultra`

这一击引起的状态净变化。两张状态表相互独立，复活前的倒地倒数可用于倒放。

```ts
export interface ConditionChange {
  readonly side: 'party' | 'enemy';
  readonly index: number;
  readonly previous: readonly Readonly<BattleStatus>[];
  readonly current: readonly Readonly<BattleStatus>[];
  readonly down?: Readonly<{
      from: number;
      to: number;
  }>;
}
```

<a id="engine-ActionResult"></a>

### `ActionResult`

来自 `project-ultra`

一条已结算的指令，包含每个目标的独立表现事件。

```ts
export interface ActionResult {
  blocked?: 'condition' | 'gone' | 'full' | 'awake' | 'sealed' | 'no-effect';
  act?: string;
  conditions?: readonly ConditionChange[];
  plan: Plan;
  message: Text;
  changes: readonly BattleChange[];
  cost: number;
  gain: number;
}
```

#### `blocked`

结算时条件不再成立等造成的无效行动，保留资源。命中后被闪避或吸收不在此列。

#### `act`

真正执行的行动 ID。条件失效、目标离场或行动未提供 ID 时省略。

#### `conditions`

实际执行时在同一行动内合并，未变更则省略。动画通过 action:cue 在命中时读取。

<a id="engine-CombatPhase"></a>

### `CombatPhase`

来自 `project-ultra`

选令、敌方弹幕、胜利或失败。

```ts
export type CombatPhase = 'plan' | 'wave' | 'won' | 'lost';
```

## [src/engine/combat/moves.ts](../src/engine/combat/moves.ts)

<a id="engine-MoveObservation"></a>

### `MoveObservation`

来自 `project-ultra`

条件评估时由作者标出的事实。没有上一波等情况下 value 可缺失。

```ts
export interface MoveObservation {
  readonly id: string;
  readonly value: number | string | boolean | undefined;
  readonly matched: boolean;
}
```

<a id="engine-MoveProbe"></a>

### `MoveProbe`

来自 `project-ultra`

只在本次选招检查期间可用。每个招式最多记录 32 项，超出或延迟记录不影响决策。

```ts
export type MoveProbe = (id: string, value: MoveObservation['value'], matched: boolean) => void;
```

<a id="engine-MoveRating"></a>

### `MoveRating`

来自 `project-ultra`

选招时一个候选的快照。未通过条件时不计算权重，冷却单位为完整回合。

```ts
export interface MoveRating {
  readonly id: string;
  readonly priority: number;
  readonly cooldown: number;
  readonly used: number;
  readonly limit?: number;
  readonly weight?: number;
  readonly observations?: readonly MoveObservation[];
  readonly blocked?: 'spent' | 'cooldown' | 'condition' | 'weight' | 'priority';
}
```

<a id="engine-MoveDecision"></a>

### `MoveDecision`

来自 `project-ultra`

一次独立的抽签。rolled 是原抽选，move 是重定向后的选项。均可能为空。

```ts
export interface MoveDecision {
  readonly round: number;
  readonly choices: readonly MoveRating[];
  readonly pausedBy?: Readonly<BattleStatus>;
  readonly rolled?: string;
  readonly move?: string;
}
```

#### `pausedBy`

暂停出手的状态快照。此时 choices 为空，没有运行任何条件或抽签。

## [src/engine/combat/rules.ts](../src/engine/combat/rules.ts)

<a id="engine-fieldHealing"></a>

### `fieldHealing`

来自 `project-ultra`

探索回复量。仅消耗品参与治疗。

```ts
export function fieldHealing(item: Readonly<Item>): number;
```

<a id="engine-battleItem"></a>

### `battleItem`

来自 `project-ultra`

战斗菜单与战斗指令校验采用相同的可用目录。

```ts
export function battleItem(item: Readonly<Item>): boolean;
```

<a id="engine-allyEffect"></a>

### `allyEffect`

来自 `project-ultra`

判断法术菜单应该列出哪一方的目标。

```ts
export function allyEffect(effect: Effect): boolean;
```

## [src/engine/combat/status.ts](../src/engine/combat/status.ts)

签名中使用的本地类型

```ts
type Fighter = HeroState | EnemyState;
type Changes = BattleChange[];
```

<a id="engine-departureSeal"></a>

### `departureSeal`

来自 `project-ultra`

返回当前拦住这种退场方式的第一项状态。可在菜单、脚本、选招与实际结算中使用同一次判定。

```ts
export function departureSeal(unit: {
    readonly statuses?: readonly Readonly<BattleStatus>[];
}, way: 'spare' | 'pacify'): Readonly<BattleStatus> | undefined;
```

## [src/engine/controls.ts](../src/engine/controls.ts)

<a id="engine-PadSample"></a>

### `PadSample`

来自 `project-ultra`

Gamepad API 的最小只读子集，方便发布前用录制输入复测。

```ts
export type PadSample = Pick<Gamepad, 'mapping' | 'connected' | 'axes' | 'buttons'>;
```

<a id="engine-gamepadActions"></a>

### `gamepadActions`

来自 `project-ultra`

标准手柄的左摇杆有回差，约半程按下、回到三分之一时松开，避免死区抖动。

```ts
export function gamepadActions(pads: ArrayLike<PadSample | null>, prior: ReadonlySet<string>): Set<string>;
```

<a id="engine-padDirection"></a>

### `padDirection`

来自 `project-ultra`

将触摸方向盘中的相对位置转为方向，支持滑动转向、对角线及中心死区。

```ts
export function padDirection(x: number, y: number): {
    x: string | undefined;
    y: string | undefined;
};
```

<a id="engine-MenuRepeat"></a>

### `MenuRepeat`

来自 `project-ultra`

仅菜单导航使用固定时间的方向连发。操作键始终保留物理按下沿。

```ts
export class MenuRepeat {
  clear(): void;
  step(dt: number, held: ReadonlySet<string>, pressed: Set<string>): void;
}
```

## [src/engine/cutscene.ts](../src/engine/cutscene.ts)

<a id="engine-Track"></a>

### `Track`

来自 `project-ultra`

一个画面轨道。at 与 duration 均以秒为单位，重叠轨道按声明顺序合成。

```ts
export interface Track<T> {
  at: number;
  duration: number;
  enter?: () => void;
  draw?: (target: T, progress: number, elapsed: number) => void;
}
```

#### `enter`

轨道开始时触发一次音效等瞬时表现。跳过演出时不补发。

#### `draw`

采样当前画面，progress 范围为 [0,1)，elapsed 为本轨已播放秒数。

<a id="engine-Cutscene"></a>

### `Cutscene`

来自 `project-ultra`

纯时间驱动的演出。通过泛型传入渲染目标，不依赖 Canvas。

可以同时叠加背景、镜头、角色和字幕。剧情进度应写在台词事件中，以允许安全跳过。

```ts
export class Cutscene<T> {
  readonly duration: number;
  constructor(...tracks: Track<T>[]);
  get elapsed(): number;
  seek(time: number): void;
  get done(): boolean;
  update(dt: number): void;
  skip(): void;
  draw(target: T): void;
}
```

#### `constructor`

每次播放新建实例，不共享计时或音效状态。

#### `elapsed`

已播放秒数，宿主可以连同场景 ID 一起保存。

#### `seek`

定位到指定位置，之前的音效不会重放。超出时长则定位至终点。

#### `done`

是否已经结束。

#### `update`

按顺序触发跨过的事件。首次传入 0 可触发开场音。

#### `skip`

跳过余下演出和未触发的提示音。

#### `draw`

重绘当前帧，不推进时间。

## [src/engine/encounter.ts](../src/engine/encounter.ts)

<a id="engine-EncounterContext"></a>

### `EncounterContext`

来自 `project-ultra`

将一场战斗绑定到游戏实例。默认新建独立的事件、作用域和记忆。

```ts
export interface EncounterContext {
  id?: string;
  story?: boolean;
  events?: GameBus;
  memory?: Memory;
  deferStart?: boolean;
  validateDeployment?: (changes: import('./combat.ts').Deployment) => void;
}
```

#### `validateDeployment`

宿主额外检查剧情名册、资源或 DLC 条件，失败时抛错以拒绝换阵。

<a id="engine-Encounter"></a>

### `Encounter`

来自 `project-ultra`

串联多人指令、攻击判定、行动日志和弹幕的无界面控制器。

每个实例只拥有一场遭遇的状态。可自定义界面或直接使用底层 Combat。

```ts
export class Encounter {
  readonly combat: Combat;
  readonly events: GameBus;
  readonly scope: GameScope;
  readonly memory: Memory;
  readonly id: string;
  readonly story: boolean;
  readonly spec: EncounterSpec;
  readonly attempt: number;
  readonly assisted: boolean;
  get aid(): import("./encounter.ts").RetryAid | undefined;
  stage: Stage;
  cursor: number;
  get round(): number;
  get arena(): import("./arena.ts").Arena | undefined;
  get waveFrame(): import("./encounter.ts").WaveFrame | undefined;
  get speech(): import("./encounter.ts").SpeechFrame | undefined;
  setSpeechPages(ends: readonly number[]): void;
  get intents(): readonly import("./encounter.ts").AttackIntent[];
  get lastWave(): import("./encounter.ts").WaveReport | undefined;
  readonly i18n: I18n;
  get message(): string;
  set message(value: string);
  get log(): string[];
  elapsed: number;
  flash: number;
  injured: number;
  lastPlans: readonly Plan[];
  lastQuality: readonly number[];
  readonly commands: CommandTree;
  get menuPath(): readonly string[];
  get departure(): Readonly<Departure> | undefined;
  get finished(): boolean;
  get targetAction(): "item" | "attack" | "act" | "magic" | "spare" | "defend" | undefined;
  previewTarget(option?: Option, quality?: number | readonly number[]): import("./combat.ts").TurnForecast | undefined;
  timing?: AttackTrack;
  get lineup(): Lineup;
  get enemies(): readonly import("./index.ts").EnemyLife[];
  get moves(): readonly import("./index.ts").MoveLife[];
  get waveScope(): GameScope | undefined;
  injuredParty: readonly number[];
  constructor(spec: EncounterSpec, heroes: Hero[], items?: Item[], notify?: FeedbackSink, i18n?: I18n, retry?: Retry, context?: EncounterContext);
  start(): void;
  rehearse(index: number): import("./arena.ts").Arena;
  dispose(): void;
  get attacker(): number;
  get meter(): number;
  get options(): Option[];
  get menu(): import("./encounter.ts").MenuFrame;
  get menuEffects(): import("./index.ts").Pipeline<import("./encounter.ts").MenuFrame, import("./encounter.ts").MenuContext>;
  get buttons(): import("./encounter.ts").MenuButton[];
  get pageSize(): 3 | 6;
  get page(): number;
  turnPage(dir: -1 | 1): boolean;
  pick(x: number, y: number): number | undefined;
  leave(exit?: Departure): boolean;
  adjustTP(amount: number, source?: string): number;
  submit(command: Command): boolean;
  optionKey(option: Option): string;
  focus(index: number): boolean;
  inspect(): boolean;
  choose(index: number): void;
  back(): void;
  step(dt: number, held: ReadonlySet<string>, pressed: ReadonlySet<string>, pointer?: Point): void | undefined;
}
```

#### `attempt`

当前是本次遭遇的第几次尝试，从一开始。

#### `assisted`

本次尝试是否启用了重试援助。

#### `aid`

战败后可选择的援助，尚未解锁时返回 undefined。

#### `round`

从 0 开始的回合序号。

#### `arena`

正在进行的弹幕模拟。

#### `waveFrame`

弹幕进出场的进度。活动阶段时钟只由物理更新推进。

#### `speech`

当前正在发言的敌人和已显示的台词。

#### `setSpeechPages`

向打字机提交当前台词的页界。只影响翻页和等待，不重跑敌方策略。

#### `intents`

敌方当前意图，包含攻击目标与来源。

#### `lastWave`

已完成的最近一波统计。

#### `message`

当前选令提示。

#### `log`

使用当前语言渲染最后一轮战报。

#### `lastPlans`

最近结算的行动快照，供演出使用。

#### `lastQuality`

按角色下标索引的攻击判定成绩。

#### `menuPath`

当前作者菜单的路径，内置目标和明细页沿用所属分支。

#### `departure`

非胜败结束的原因及带回规则。

#### `finished`

已经进入结算界面。

#### `targetAction`

正在为哪项行动选人。离开选取页面时返回 undefined。

#### `previewTarget`

在选敌或选队友时试算当前目标。传入已显示的选项可以省去重复查询。尚未选择具体行动时没有结果。

- 参数 `option`　目标行，省略时读取光标所在项。
- 参数 `quality`　普攻假设的准确度，默认正中。

#### `timing`

当前攻击时序。保留到下一次结算，方便回看各队员成绩。

#### `lineup`

脚本可在任意时间请求援军、临时退场或换人，演出与选令不会被截断。

#### `enemies`

所有实例的作用域，离场者保留可查询身份，临时行为自动结束。

#### `moves`

当前轮已生效的各个出手者。离场者的作用域会提前释放。

#### `waveScope`

波次本地的临时资源，结束时撤销。

#### `constructor`

配置战斗和可选的反馈接收器。

#### `start`

存档验证及宿主赋值之后才派发开始事件。重复调用无效。

#### `rehearse`

在一场全新且独立的遭遇上构造练习。支持需要个体行为、换阵和中间回合事件的情境。

#### `dispose`

释放此战斗注册的临时监听与计时器。

#### `attacker`

当前等待攻击判定的队员索引。

#### `meter`

0 到 1 的判定条位置，目标为 0.75。

#### `options`

当前阶段的选项。自定义菜单节点有稳定的 key，原生选项保留数字 id。

#### `menu`

当前菜单脚本的采样值。

#### `menuEffects`

可随场景、插件或敌人一同撤销的菜单变换。先计算模板，再按层叠加。

#### `buttons`

当前页可见按钮及其逻辑坐标。

#### `pageSize`

每页可见项数。根命令六项，列表按当前菜单变换显示三项或六项。

#### `page`

子菜单页码，编号从零开始。

#### `turnPage`

子菜单切页，保留行列位置，末页不够时选末项。

#### `pick`

返回点击命中的显示索引。

#### `leave`

以作者自定原因离场，不提交胜利分支。默认保留战斗中实际消耗的 HP、道具与记忆。

#### `adjustTP`

按来源调整 TP，适合菜单事件、关卡机关和临时奖励。不会伪造擦弹、伤害或防御。

- 参数 `amount`　正数为获得，负数为消耗或抽走。只接受安全整数。
- 参数 `source`　事件目标，供同场不同来源过滤。
- **返回值**　实际变化。取消、递归、战斗结束或无可用资源时为 0。

#### `submit`

通过与原生按钮相同的预算、目标和队员占用检查提交行动。

#### `optionKey`

入口的作者键，内置目标与明细回退到阵营或指令加原始下标。

#### `focus`

移动到有效的显示编号，不执行指令。

#### `inspect`

查看当前指令、分支、目标或明细，包括禁用的选项。活动占用输入或菜单暂时消失时无效。

- **返回值**　已派发且没有被取消。默认不改变光标和计划。

#### `choose`

按显示顺序选择，键盘、指针、脚本共用一条事件路径。

#### `back`

逐级后退，到达根菜单后尝试撤回上一位队员的计划。

#### `step`

推进一次战斗。菜单支持方向键、确认、返回。

- 参数 `dt`　秒数，建议固定步长 1/60。
- 参数 `held`　按住的动作。
- 参数 `pressed`　刚按下的动作。
- 参数 `pointer`　可选的闪避目标，使用弹幕场坐标。

## [src/engine/encounter/cast.ts](../src/engine/encounter/cast.ts)

<a id="engine-CastTiming"></a>

### `CastTiming`

来自 `project-ultra`

每招的蓄力、出手、收势秒数。缺省值为 0.36、0.115、0.195，零会跳过该段。

```ts
export interface CastTiming {
  prepare?: number;
  release?: number;
  recover?: number;
}
```

<a id="engine-CastPose"></a>

### `CastPose`

来自 `project-ultra`

按攻击者、实际发射和延迟独立采样的动作。负 age 表示尚未出手。

```ts
export interface CastPose {
  phase: 'prepare' | 'hold' | 'release' | 'recover';
  progress: number;
  volley: number;
  age: number;
}
```

<a id="engine-sampleCast"></a>

### `sampleCast`

来自 `project-ultra`

从相对发射时间取姿势，供素材图集、时间轴和自定义绘制复用。

- 参数 `age`　负值从预备到首次射击倒数，非负值为发射后经过的秒数。
- 参数 `timing`　动作各段时长。蓄力较短时在其开始前保持起手姿势。
- 参数 `volley`　已发生的发射编号。传 -1 表示仍未发射，倒数结束后只等待。

```ts
export function sampleCast(age: number, timing?: CastTiming, volley?: number): CastPose;
```

<a id="engine-castPose"></a>

### `castPose`

来自 `project-ultra`

按本次攻击的局部时间和最近发射计算蓄力、出手、收势状态。

```ts
export function castPose(b: Encounter, index: number): CastPose | undefined;
```

## [src/engine/encounter/events.ts](../src/engine/encounter/events.ts)

<a id="engine-Departure"></a>

### `Departure`

来自 `project-ultra`

在任何阶段直接结束遭遇。不发放胜利奖励，按显式选项决定资源与脚本记忆是否带回。

```ts
export interface Departure {
  id: string;
  title?: Text;
  keepHP?: boolean;
  keepItems?: boolean;
  keepMemory?: boolean;
}
```

<a id="engine-BattleInput"></a>

### `BattleInput`

来自 `project-ultra`

当前逻辑帧的按键、指针和模拟步长，可由输入拦截器替换。

```ts
export interface BattleInput {
  battle: Encounter;
  dt: number;
  held: ReadonlySet<string>;
  pressed: ReadonlySet<string>;
  pointer?: Point;
}
```

<a id="engine-MenuSelection"></a>

### `MenuSelection`

来自 `project-ultra`

选择前捕获的选项与入口。key 不受换肤、翻译和显示序号影响。

```ts
export interface MenuSelection extends CommandContext {
  key: string;
  stage: Stage;
  index: number;
  option: Option;
}
```

<a id="engine-MenuContact"></a>

### `MenuContact`

来自 `project-ultra`

菜单危险物接触光标。可取消，或单独调整伤害与保护秒数。

```ts
export interface MenuContact {
  battle: Encounter;
  button: MenuButton;
  actor: number;
  hazard: MenuHazard;
  damage: number;
  immunity: number;
}
```

<a id="engine-PlanRequest"></a>

### `PlanRequest`

来自 `project-ultra`

可拦截的行动。未通过资源、协作或目标检查的计划不会进入提交事件。

```ts
export interface PlanRequest {
  battle: Encounter;
  actor: number;
  command: Command;
}
```

<a id="engine-ActionCue"></a>

### `ActionCue`

来自 `project-ultra`

行动演出的独立时标。跳过未播完的动作只收到 skip，不补发未发生的 impact。

```ts
export interface ActionCue {
  battle: Encounter;
  result: ActionResult;
  index: number;
  moment: 'start' | 'impact' | 'end' | 'skip';
  at: number;
}
```

<a id="engine-EnemyLife"></a>

### `EnemyLife`

来自 `project-ultra`

一个在场敌人的活动作用域。结束回调在该实例离场时运行。

```ts
export interface EnemyLife {
  battle: Encounter;
  agent: EnemyAgent;
  scope: GameScope;
}
```

<a id="engine-MoveLife"></a>

### `MoveLife`

来自 `project-ultra`

同一角色在一轮中获准执行的全部意图。多路攻击共享一次生命周期，待命离场、重选招与战斗结束时一起释放。

```ts
export interface MoveLife extends EnemyLife {
  readonly round: number;
  readonly intents: readonly ReadyIntent[];
}
```

<a id="engine-BattleEvents"></a>

### `BattleEvents`

来自 `project-ultra`

一场战斗中的输入、命令、菜单、阶段和离场生命周期。

<details>
<summary>展开完整声明</summary>

```ts
export interface BattleEvents {
  'battle:status': BattleStatusDelta;
  'battle:vitals': VitalsChange;
  'timing:chart': TimingChart;
  'timing:input': BattleInput & {
      confirm: boolean;
  };
  'timing:early': {
      battle: Encounter;
      actor: number;
      remaining: number;
  };
  'timing:judge': StrikeGrade;
  'timing:result': Readonly<StrikeGrade>;
  'lineup:before': LineupRequest;
  'lineup:change': LineupRequest & {
      result: DeploymentResult;
  };
  'lineup:reject': LineupRequest & {
      issue: Incident;
  };
  'enemy:withdraw': EnemyLife;
  'battle:tp': {
      battle: Encounter;
      previous?: TensionReadout;
      current: TensionReadout;
  };
  'battle:tpRequest': {
      battle: Encounter;
      source: string;
      amount: number;
  };
  'battle:tpAdjusted': {
      battle: Encounter;
      source: string;
      amount: number;
      applied: number;
      previous: number;
      current: number;
  };
  'menu:target': {
      battle: Encounter;
      previous?: TargetReadout;
      current?: TargetReadout;
  };
  'enemy:enter': EnemyLife;
  'enemy:leave': EnemyLife & {
      reason: Resolution;
  };
  'enemy:phase': EnemyLife & {
      previous: number;
      phase: number;
      crossing?: PhaseCrossing;
  };
  'enemy:skip': EnemyLife & {
      status: Readonly<BattleStatus>;
  };
  'enemy:select': EnemyLife & {
      proposal: MoveDecision;
      move?: string;
  };
  'enemy:intent': EnemyLife & {
      intent?: Intent;
  };
  'team:intents': {
      battle: Encounter;
      team: TeamTurn;
      intents: readonly AttackIntent[];
  };
  'team:ready': {
      battle: Encounter;
      round: number;
      accepted: readonly ReadyIntent[];
  };
  'action:reject': {
      battle: Encounter;
      issue: Incident;
      plan?: Plan;
  };
  'action:cue': ActionCue;
  'action:result': {
      battle: Encounter;
      result: ActionResult;
      index: number;
  };
  'action:blocked': {
      battle: Encounter;
      result: ActionResult;
      index: number;
      reason: NonNullable<ActionResult['blocked']>;
  };
  'action:change': {
      battle: Encounter;
      change: BattleChange;
      result?: ActionResult;
  };
  'wave:start': {
      battle: Encounter;
      arena: Arena;
      scope: GameScope;
  };
  'wave:end': {
      battle: Encounter;
      arena?: Arena;
      report: WaveReport;
  };
  'wave:contact': {
      battle: Encounter;
      contact: Contact;
      agent?: EnemyAgent;
  };
  'battle:damage': {
      battle: Encounter;
      index: number;
      damage: number;
      source?: number;
  };
  'battle:hurt': {
      battle: Encounter;
      index: number;
      damage: number;
      source?: number;
  };
  'battle:round': {
      battle: Encounter;
      round: number;
  };
  'battle:input': BattleInput;
  'battle:step': BattleInput;
  'battle:stage': {
      battle: Encounter;
      from: Stage;
      stage: Stage;
  };
  'battle:beforeExit': {
      battle: Encounter;
      exit: Departure;
  };
  'battle:exit': {
      battle: Encounter;
      exit: Departure;
  };
  'menu:contact': MenuContact;
  'menu:hurt': MenuContact;
  'menu:before': MenuSelection;
  'menu:blocked': MenuSelection & {
      reason: NonNullable<Option['obstacle']>['reason'] | 'locked';
      message: string;
  };
  'menu:open': MenuSelection;
  'menu:after': MenuSelection;
  'menu:change': MenuChange;
  'menu:page': {
      battle: Encounter;
      previous?: MenuPage;
      current?: MenuPage;
  };
  'menu:focus': MenuSelection;
  'menu:inspect': MenuSelection;
  'menu:back': CommandContext & {
      stage: Stage;
  };
  'plan:before': PlanRequest;
  'plan:rejected': PlanRequest;
  'plan:after': PlanRequest;
}
```

</details>

#### `'battle:status'`

操作或逻辑步提交后，报告队员和敌人临时效果的新增、更新或移除。目标是效果 ID。

#### `'battle:vitals'`

操作或逻辑步提交后，生命、护盾、倒地、防御、饶恕、疲惫、阶段或在场情况改变。目标是单位实例 ID。

#### `'timing:chart'`

计划收齐后、本轮计时前，改变队员顺序或间隔。取消时使用原始配置。

#### `'timing:input'`

调整本步判定时间 dt 或确认标志 confirm。取消会暂停本步判定条。

#### `'timing:early'`

过早按下未消耗当前行。remaining 为距开始接受输入的秒数。

#### `'timing:judge'`

以 0 到 1 覆盖本次判定的 quality。取消使用原始成绩。

#### `'timing:result'`

当前队员的判定已生效，伤害尚未结算。

#### `'lineup:before'`

换阵提交前可修改 changes 或取消整批调动。

#### `'lineup:change'`

双方阵容已变，临时离场作用域已释放，新上场个体已装配。

#### `'lineup:reject'`

换阵校验失败，整批未提交。

#### `'enemy:withdraw'`

敌人暂时离开，随即清理本次上场的作用域。不会结算招募或胜负。

#### `'battle:tp'`

进入战斗或已结算 TP、预留余额、消耗预览、黑暗状态变化。重绘不触发。

#### `'battle:tpRequest'`

脚本申请增加或抽走已到账 TP。可以取消或重写 amount。

#### `'battle:tpAdjusted'`

脚本请求已处理。报告实际变化，包含触顶和被预留挡住的零变化。

#### `'menu:target'`

打开目标页、移动至另一目标、目标读数变化或退出选取。离开时 current 为空。

#### `'enemy:enter'`

敌人实例已完成初始化。可挂载当前个体的行为。

#### `'enemy:leave'`

敌人离场，个体作用域即将清理。可读取离场原因。

#### `'enemy:phase'`

敌人切换阶段。包含从 0 计的前后编号，规则触发时附达标原因、用时与双方路线进度。

#### `'enemy:skip'`

因状态跳过本次出手。状态为快照。此时解除只影响后续机会，不补抽招式。

#### `'enemy:select'`

招式抽签后、执行前。可将 move 改为同层有效候选或取消，不扣次数。

#### `'enemy:intent'`

个体给出了本轮意图。可以改写 intent 或取消出手。

#### `'team:intents'`

队伍合成攻击之前。可以替换整个意图列表。

#### `'team:ready'`

编队、拦截与校验都完成后，公布本轮实际采用的行动快照。全被拦截时列表为空。

#### `'action:reject'`

结算出错并撤回本轮计划。issue 包含故障位置。

#### `'action:cue'`

演出经过开始、命中、结束或跳过时标。

#### `'action:result'`

一个队员的行动已结算，接下来逐条发送变化。

#### `'action:blocked'`

一项已确认的行动在实际结算时失效，资源未扣除。reason 给出原因，原行动仍有战报。

#### `'action:change'`

生命、状态或其他战斗值发生变化。敌我用不同目标标识。

#### `'wave:start'`

战斗波次和独立作用域就绪。

#### `'wave:end'`

波次报告已生成，尚未清理本波作用域。

#### `'wave:contact'`

战斗处理弹体接触前。可改 contact，已发生的物理效果不会回滚。

#### `'battle:damage'`

对一名队员算伤害之前。可改 damage 或免除本次伤害。

#### `'battle:hurt'`

队员实际扣血，数值已经过防御和吸收。

#### `'battle:round'`

战斗进入新的选令轮次。

#### `'battle:input'`

战斗逻辑步之前。可改按键、指针或步长。

#### `'battle:step'`

这一帧的战斗逻辑已处理。

#### `'battle:stage'`

战斗界面进入新阶段。轮到下一位队员也会重新进入指令页。

#### `'battle:beforeExit'`

准备撤离。可改写 exit 保存策略或拒绝撤离。

#### `'battle:exit'`

撤离已获准。剧情战斗仍需确认结果才返回地图。

#### `'menu:contact'`

菜单危险物碰到光标。可以调整伤害和保护时间。

#### `'menu:hurt'`

菜单接触已结算。damage 为实际数值。

#### `'menu:before'`

尝试确认战斗选项，锁定状态尚未检查。

#### `'menu:blocked'`

前置拦截后仍不可用的选项。option.obstacle 可进一步定位队员或所缺 TP，不会发送 menu:after。

#### `'menu:open'`

即将从父命令打开下级列表。可拦截、换页或改写子项。

#### `'menu:after'`

按钮逻辑已处理。行动是否提交请看 plan:after。

#### `'menu:change'`

指令树或明细的增删、换序、锁定与恢复。按稳定键比较，重绘不派发。

#### `'menu:page'`

菜单可见页、容量或页内入口切换。仅移动同页光标不触发，离开或暂停时 current 为空。

#### `'menu:focus'`

战斗光标移动到了另一个选项。

#### `'menu:inspect'`

按下菜单键查看光标当前选项。不会预留资源或提交指令。

#### `'menu:back'`

返回上级或撤销上一名队员的行动之前。

#### `'plan:before'`

行动排入队列前。改写 command 后仍需通过目标和资源检查。

#### `'plan:rejected'`

修改后的计划仍未通过预留检查。主动取消的请求不属于拒绝。

#### `'plan:after'`

队员行动已成功预留资源并排入队列。

## [src/engine/encounter/lineup.ts](../src/engine/encounter/lineup.ts)

<a id="engine-LineupPoint"></a>

### `LineupPoint`

来自 `project-ultra`

opening 为登场，menu 为尚未预定指令的根菜单，opposition 在我方演出后，round 在上一波结算后。

```ts
export type LineupPoint = 'opening' | 'menu' | 'opposition' | 'round';
```

<a id="engine-LineupTicket"></a>

### `LineupTicket`

来自 `project-ultra`

可查询的调度单。pending 期间可以撤销，已提交的换人不会因为原监听被销毁而反悔。

```ts
export interface LineupTicket {
  readonly id: number;
  readonly status: 'pending' | 'applied' | 'cancelled' | 'invalid' | 'closed';
  readonly result?: DeploymentResult;
  cancel: Cancel;
}
```

<a id="engine-LineupRequest"></a>

### `LineupRequest`

来自 `project-ultra`

允许监听者在提交之前改写整批调动。

```ts
export interface LineupRequest {
  readonly battle: Encounter;
  readonly point: LineupPoint;
  readonly ticket: LineupTicket;
  changes: Deployment;
}
```

<a id="engine-Lineup"></a>

### `Lineup`

来自 `project-ultra`

战斗换人接口。作用域参数可选，默认由战斗本身持有请求。

```ts
export interface Lineup {
  readonly pending: number;
  request(changes: Deployment, at?: LineupPoint | 'next', owner?: Lifetime): LineupTicket;
}
```

## [src/engine/encounter/menu-change.ts](../src/engine/encounter/menu-change.ts)

<a id="engine-MenuEntryState"></a>

### `MenuEntryState`

来自 `project-ultra`

一个稳定入口。index 是本次排序中的位置，key 用于跨帧追踪。

```ts
export interface MenuEntryState {
  readonly key: string;
  readonly index: number;
  readonly text: string;
  readonly hint: string;
  readonly disabled: boolean;
  readonly obstacle?: import('../combat.ts').ActObstacle;
  readonly lockHint?: string;
  readonly highlight?: boolean;
  readonly cost?: number;
}
```

#### `obstacle`

语义上的行动限制，可独立于提示文案监测。

#### `lockHint`

作者提供的封锁说明，按当前语言解析。

#### `highlight`

逻辑高亮，不随视觉亮度或光标位置改变。

<a id="engine-MenuReadout"></a>

### `MenuReadout`

来自 `project-ultra`

当前逻辑页的全部入口，包含分页之外的内容。suspended 时保留路径，入口为空。

```ts
export interface MenuReadout {
  readonly actor: number;
  readonly stage: MenuContext['stage'];
  readonly path: readonly string[];
  readonly suspended: boolean;
  readonly entries: readonly MenuEntryState[];
}
```

<a id="engine-MenuEntryChange"></a>

### `MenuEntryChange`

来自 `project-ultra`

单个入口的变化。新增时没有 before，移除时没有 after。

```ts
export interface MenuEntryChange {
  readonly key: string;
  readonly before?: MenuEntryState;
  readonly after?: MenuEntryState;
}
```

<a id="engine-MenuChange"></a>

### `MenuChange`

来自 `project-ultra`

一次稳定边界内发生的全部菜单变化。离开选令阶段后 current 为空。

```ts
export interface MenuChange {
  readonly battle: Encounter;
  readonly previous?: MenuReadout;
  readonly current?: MenuReadout;
  readonly changes: readonly MenuEntryChange[];
}
```

<a id="engine-menuReadout"></a>

### `menuReadout`

来自 `project-ultra`

仅读取菜单，不派发消息，不向指令树写回任何状态。

```ts
export function menuReadout(battle: Encounter): MenuReadout | undefined;
```

## [src/engine/encounter/menu-page.ts](../src/engine/encounter/menu-page.ts)

<a id="engine-MenuPage"></a>

### `MenuPage`

来自 `project-ultra`

菜单当前可见的稳定入口。页码从 0 开始，total 是总页数，size 是整页容量。

```ts
export interface MenuPage {
  readonly actor: number;
  readonly stage: MenuContext['stage'];
  readonly path: readonly string[];
  readonly page: number;
  readonly total: number;
  readonly size: 3 | 6;
  readonly keys: readonly string[];
}
```

<a id="engine-menuPage"></a>

### `menuPage`

来自 `project-ultra`

只读查询。没有菜单、暂时隐藏或当前无可见项时返回 undefined。

```ts
export function menuPage(battle: Encounter): MenuPage | undefined;
```

## [src/engine/encounter/menu.ts](../src/engine/encounter/menu.ts)

<a id="engine-MenuHazard"></a>

### `MenuHazard`

来自 `project-ultra`

可伤害菜单光标的圆形音符，与按钮使用同一个 768×432 逻辑坐标系。

```ts
export interface MenuHazard extends Point {
  id: string;
  radius: number;
  damage: number;
  warning?: boolean;
}
```

#### `id`

连续移动采用同一个 ID，瞬移和重生时换用新 ID。

#### `warning`

预警中的危险物不会造成伤害。

<a id="engine-ButtonBox"></a>

### `ButtonBox`

来自 `project-ultra`

x、y 是按钮左上角的绝对坐标。marker 是相对该角的光标锚点。

```ts
export interface ButtonBox {
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  marker?: Point;
}
```

<a id="engine-MenuMove"></a>

### `MenuMove`

来自 `project-ultra`

默认移动后的候选索引和方向。返回值超出范围时沿用候选。

```ts
export interface MenuMove {
  cursor: number;
  count: number;
  next: number;
  dir: number;
  horizontal: boolean;
}
```

<a id="engine-MenuFrame"></a>

### `MenuFrame`

来自 `project-ultra`

对当前选令页的修改。每次采样都从原始按钮位置计算，无累计漂移。

```ts
export interface MenuFrame {
  columns?: 1 | 2;
  order?: readonly Command['kind'][];
  protectedAction?: Command['kind'] | false;
  suspend?: boolean;
  locked?: readonly Command['kind'][];
  lockHints?: Partial<Record<Command['kind'], Text>>;
  offsets?: readonly Point[];
  boxes?: readonly (ButtonBox | undefined)[];
  navigate?: (move: MenuMove) => number;
  reverse?: boolean;
  hazards?: readonly MenuHazard[];
  hint?: Text;
}
```

#### `columns`

目标、分支和明细菜单每页一列或两列，每列三行。根指令区始终保留六个位置。

#### `order`

只需列出排在最前面的指令，其余按默认顺序补齐。

#### `protectedAction`

不受 locked 影响的内置指令，默认 defend。false 允许锁定全部指令。

#### `suspend`

暂时收起当前页并阻止选令和返回。菜单时钟仍推进，恢复时不补按。

#### `locked`

暂时封锁某些指令。可用 protectedAction 指定例外。

#### `lockHints`

随封锁生效的指令说明，可提供词典键或带参数的消息。

#### `offsets`

按显示索引平移指令或目标。

<a id="engine-MenuContext"></a>

### `MenuContext`

来自 `project-ultra`

每轮选令期用同一时钟。可用上轮统计对玩家做出反应。

```ts
export interface MenuContext {
  battle: Encounter;
  path: readonly string[];
  actor: number;
  time: number;
  round: number;
  combat: Combat;
  stage: 'command' | 'target' | 'detail' | 'branch';
  previous?: WaveReport;
}
```

<a id="engine-MenuScript"></a>

### `MenuScript`

来自 `project-ultra`

纯采样函数，同一时间可能被绘制、鼠标和键盘分别查询。

```ts
export type MenuScript = (ctx: MenuContext) => MenuFrame;
```

<a id="engine-MenuButton"></a>

### `MenuButton`

来自 `project-ultra`

同一份按钮矩形同时用于按键指示、鼠标命中和菜单弹幕判定。

```ts
export interface MenuButton extends Point {
  index: number;
  marker?: Point;
  opt: Option;
  list?: boolean;
  table?: boolean;
  w: number;
  h: number;
}
```

#### `table`

目标表，表头不属于命中区。手动指定 boxes 仍可覆盖每行位置。

<a id="engine-MenuPlacement"></a>

### `MenuPlacement`

来自 `project-ultra`

当前选令者的位置。子菜单以两列三行显示，每页最多六项。

```ts
export type MenuPlacement = {
    actor: number;
    members: number;
    list: boolean;
};
```

<a id="engine-partyBand"></a>

### `partyBand`

来自 `project-ultra`

根据在场顺序分配 768 像素的队员栏。四人起给选令者保留 256 像素，超过六人跟随焦点翻页。不可见项的宽为零。

```ts
export function partyBand(index: number, count: number, picking?: number, focus?: number): {
    x: number;
    w: number;
    first: number;
};
```

<a id="engine-layout"></a>

### `layout`

来自 `project-ultra`

由逻辑层给出可见区域，指令跟随当前队员，子菜单按列排列。

```ts
export function layout(options: readonly Option[], cursor: number, frame?: MenuFrame, position?: MenuPlacement): MenuButton[];
```

<a id="engine-cursorPoint"></a>

### `cursorPoint`

来自 `project-ultra`

光标有效判定为红心中心半径 4 像素，菜单移动时与按钮共同平移。

```ts
export function cursorPoint(button: MenuButton): Point;
```

## [src/engine/encounter/model.ts](../src/engine/encounter/model.ts)

<a id="engine-WaveFactory"></a>

### `WaveFactory`

来自 `project-ultra`

每次进入敌方回合都创建新波次，以隔离发射计数器。

```ts
export type WaveFactory = (round: number, combat: Combat, agent?: EnemyAgent) => ArenaOptions;
```

<a id="engine-PracticeTurn"></a>

### `PracticeTurn`

来自 `project-ultra`

一个练习情境中的选令阶段。按真实出手顺序填写，未指定的空闲队员自动防御。

```ts
export interface PracticeTurn {
  lineup?: import('../combat.ts').Deployment;
  commands?: readonly Command[];
  quality?: number | readonly number[];
}
```

#### `lineup`

本轮计划开始前调动参战者，使用与正式战斗相同的原子校验。

#### `quality`

攻击时机。省略时按满分，数组按队员原始下标索引。

<a id="engine-PracticeScenario"></a>

### `PracticeScenario`

来自 `project-ultra`

用敌人实际选招逻辑生成合击或阶段变体。仅作为练习目录的附加项，不改变正式轮换。

从新战斗开始按顺序结算指令，跳过前面回合的弹幕，只模拟最后一回合的攻击。

```ts
export interface PracticeScenario {
  reactive?: boolean;
  name: string;
  turns?: readonly PracticeTurn[];
  previous?: WaveReport;
}
```

#### `reactive`

通过 Encounter.rehearse 启用跳过回合的行动、换阵、选招、离场、阶段与回合事件。

#### `turns`

默认首回合全员防御。

#### `previous`

可选的上波报告，用于复现依赖接触统计的策略分支。

<a id="engine-EncounterSpec"></a>

### `EncounterSpec`

来自 `project-ultra`

一次遭遇的数据。波次默认循环，也可以由工厂按敌人的状态选择。

```ts
export interface EncounterSpec {
  enemies: Enemy[];
  waves: WaveFactory[];
  waveNames?: readonly string[];
  scenarios?: readonly PracticeScenario[];
  wavePolicy?: 'individual' | 'shared';
  coordinate?: (team: TeamTurn) => readonly AttackIntent[];
  setup?: (battle: Encounter) => void | Cancel;
  strategy?: EnemyStrategy;
  menu?: MenuScript;
  commands?: CommandSource;
  retryAid?: RetryAid;
  defeatLines?: readonly string[];
  tp?: number;
  rules?: BattleRules;
  flavor?: string;
  boss?: boolean;
  art?: string;
  hitTarget?: (battle: Combat, hits: number) => number;
}
```

#### `waveNames`

可选的波次名，顺序与 waves 对应，可使用翻译键。

#### `scenarios`

附加的实战情境，排列在所有单独波次之后。

#### `wavePolicy`

选择每个实例的默认波次。shared 兼容原有整队共用单个攻击的关卡。

#### `coordinate`

对选出的意图进行组队、互相支援或整体改写。

#### `setup`

开场注册本关规则，返回清理函数。

#### `strategy`

逐个处理未配置 brain 或 moves 的在场敌人。

#### `menu`

选令期可按时间扰动按钮或发射菜单弹幕。

#### `commands`

自定义顶层与任意深度子菜单。省略时使用六项内置命令。

#### `retryAid`

剧情战败选项，默认不提供援助。

#### `defeatLines`

按失败次数选取台词，超出范围时使用最后一句。

#### `flavor`

选择指令时显示的场景文案。

#### `boss`

开启首领配乐。

#### `art`

可选的场景资源标识，供绘图钩子分派。

#### `hitTarget`

返回受击成员的索引。默认依次轮换存活成员。

<a id="engine-Option"></a>

### `Option`

来自 `project-ultra`

指令菜单项。id 表示原始数组索引，过滤掉退场目标后仍然有效。

```ts
export interface Option {
  id: number;
  key?: string;
  icon?: string | readonly string[];
  highlight?: boolean;
  text: string;
  hint: string;
  disabled?: boolean;
  lockHint?: Text;
  obstacle?: ActObstacle;
  owner?: string;
  helpers?: readonly number[];
  cost?: number;
  side?: 'enemy' | 'party';
}
```

#### `highlight`

此刻值得留意的指令，独立于焦点与可用性。

#### `lockHint`

仅在禁用时显示的原因。未设置时使用默认提示。

#### `obstacle`

行动条件、队友或 TP 导致的限制。不依赖本地化文字。

#### `owner`

这组行动所属的对手实例。

#### `cost`

渲染消耗预览，不在此扣费。

#### `side`

显式标识目标阵营，允许队友和敌人重名。

<a id="engine-Feedback"></a>

### `Feedback`

来自 `project-ultra`

一次战斗对宿主发出的音效或反馈事件。

```ts
export type Feedback = 'notice' | 'move' | 'ok' | 'pulse' | 'spinIn' | 'spinOut' | 'hit' | 'win' | 'back' | 'error' | 'attack' | 'critical' | 'foeHit' | 'evade' | 'freeze' | 'heal' | 'magic' | 'spare' | 'defend' | 'graze' | 'shoot' | 'jump' | 'lose' | 'talk';
```

<a id="engine-Speech"></a>

### `Speech`

来自 `project-ultra`

敌方发言。speaker 默认使用发言敌人的名字。

```ts
export interface Speech {
  text: Text;
  bubble?: string;
  speaker?: string;
  voice?: number;
  speed?: number;
  hold?: number;
}
```

#### `bubble`

主题中的气泡组件标识。核心只传递键，排版由宿主决定。

#### `hold`

打印完成后停留秒数，默认 1.3。

<a id="engine-ContactCounts"></a>

### `ContactCounts`

来自 `project-ultra`

统计真实命中、擦弹、完美格挡、净化与其他接触次数。

```ts
export type ContactCounts = Readonly<Record<Contact['kind'], number>>;
```

<a id="engine-WaveReport"></a>

### `WaveReport`

来自 `project-ultra`

本轮概要。bySource 只统计具有来源的接触。

```ts
export interface WaveReport {
  counts: ContactCounts;
  bySource: readonly ContactCounts[];
  damage: readonly number[];
  seconds: number;
  tp: number;
  emitted: number;
}
```

<a id="engine-EnemyTurn"></a>

### `EnemyTurn`

来自 `project-ultra`

在所有玩家指令完成后调用，每个在场的敌人只调用一次。

```ts
export interface EnemyTurn {
  combat: Combat;
  agent: EnemyAgent;
  live: readonly EnemyAgent[];
  index: number;
  enemy: Readonly<EnemyState>;
  round: number;
  previous?: WaveReport;
}
```

<a id="engine-TeamTurn"></a>

### `TeamTurn`

来自 `project-ultra`

整队协作阶段。可查看已经各自选出的攻击及所有在场实例。

```ts
export interface TeamTurn {
  combat: Combat;
  round: number;
  live: readonly EnemyAgent[];
  previous?: WaveReport;
  intents: readonly AttackIntent[];
}
```

<a id="engine-Response"></a>

### `Response`

来自 `project-ultra`

依据命中、弹反等波次统计所作的反应，可改变后续阶段。

```ts
export interface Response {
  damage?: number;
  mercy?: number;
  fatigue?: number;
  dispel?: string;
  status?: BattleStatus;
}
```

<a id="engine-Intent"></a>

### `Intent`

来自 `project-ultra`

一个敌人的回合。仅提供 lines 即可演出不发射的发言。

```ts
export interface Intent {
  wave?: number | WaveFactory;
  delay?: number;
  cast?: CastTiming;
  lines?: readonly Speech[];
  target?: number | 'all' | 'weakest' | 'strongest' | 'rotate';
  inflict?: BattleStatus;
  respond?: (report: WaveReport, source: ContactCounts) => Response | undefined;
}
```

#### `delay`

从敌方回合开始到本层发射起点的秒数，按 120 Hz 物理帧对齐。

#### `cast`

本次意图独立的动作时长，实发时由 arena:volley 重新计算姿势。

#### `inflict`

子弹穿透护盾并造成伤害时附加的状态。

#### `respond`

在所有敌人的波次结束后按原始索引执行。

<a id="engine-EnemyStrategy"></a>

### `EnemyStrategy`

来自 `project-ultra`

返回空值让本轮休息。策略可以读取目标状态、回合与上轮统计。

```ts
export type EnemyStrategy = (ctx: EnemyTurn) => Intent | undefined;
```

<a id="engine-AttackIntent"></a>

### `AttackIntent`

来自 `project-ultra`

由策略选好攻击来源与目标后的意图。

```ts
export interface AttackIntent extends Omit<Intent, 'target'> {
  source: number;
  move?: string;
  target?: number | 'all';
}
```

#### `move`

使用招式表时关联的招式名。协同脚本可以选择保留或去掉这一归属。

<a id="engine-ReadyIntent"></a>

### `ReadyIntent`

来自 `project-ultra`

编队后通过校验的一项行动，不暴露发言、弹幕工厂或状态对象。

```ts
export type ReadyIntent = Readonly<{
    source: number;
    move?: string;
    target?: number | 'all';
    wave?: number | 'custom';
}>;
```

<a id="engine-FeedbackSink"></a>

### `FeedbackSink`

来自 `project-ultra`

音效接收器。talk 的第二个参数为发音配置编号。

```ts
export type FeedbackSink = (event: Feedback, voice?: number) => void;
```

## [src/engine/encounter/options.ts](../src/engine/encounter/options.ts)

<a id="engine-Stage"></a>

### `Stage`

来自 `project-ultra`

遭遇的当前阶段，供界面选择合适的指令、弹幕或结算面板。

```ts
export type Stage = 'command' | 'target' | 'detail' | 'branch' | 'timing' | 'log' | 'speech' | 'wave' | 'won' | 'lost' | 'escaped';
```

## [src/engine/encounter/playback.ts](../src/engine/encounter/playback.ts)

<a id="engine-beat"></a>

### `beat`

来自 `project-ultra`

相邻两条指令的开始时间间隔，以秒计。

```ts
export const beat = 0.5;
```

<a id="engine-impactTime"></a>

### `impactTime`

来自 `project-ultra`

一条行动从起手到命中的时间。

```ts
export function impactTime(row: ActionResult): 0.24 | 0.18 | 0.1 | 0.14;
```

<a id="engine-HeroPose"></a>

### `HeroPose`

来自 `project-ultra`

按命中时刻取样的队员读数。状态和倒地倒数与画面上的生命同步。

```ts
export interface HeroPose {
  hp: number;
  down: number;
  defending: boolean;
  statuses: readonly Readonly<BattleStatus>[];
}
```

<a id="engine-EnemyPose"></a>

### `EnemyPose`

来自 `project-ultra`

当前要绘制的敌人状态。age 是从反应开始到现在的秒数。

```ts
export interface EnemyPose {
  statuses?: readonly Readonly<BattleStatus>[];
  cast?: CastPose;
  talking?: boolean;
  expression?: string;
  state: 'idle' | 'speak' | 'cast' | 'hurt' | 'dodge' | 'tired' | 'ready' | 'block' | Resolution;
  age: number;
  hp: number;
  mercy: number;
  spareSealed?: boolean;
  tired: boolean;
  amount: number;
}
```

#### `statuses`

当前演出时刻的临时效果，包含尚未击穿的护盾。

#### `spareSealed`

只影响饶恕标记。播放命中之前保持旧状态。

<a id="engine-playback"></a>

### `playback`

来自 `project-ultra`

按真实的结算顺序回放，不能提前显示还未发生的治疗、倒地或离场。

```ts
export function playback(b: Encounter): {
    heroes: HeroPose[];
    foes: EnemyPose[];
    tp: number;
    lines: number;
};
```

## [src/engine/encounter/practice.ts](../src/engine/encounter/practice.ts)

<a id="engine-practiceTop"></a>

### `practiceTop`

来自 `project-ultra`

标准训练坐标中战场原点离画布顶部的距离。录像内指针坐标相对战场原点保存。

```ts
export const practiceTop = 58;
```

<a id="engine-practiceCount"></a>

### `practiceCount`

来自 `project-ultra`

独立波次在前，追加实战情境。原波次序号和正式战斗轮换不受影响。

```ts
export function practiceCount(spec: EncounterSpec): number;
```

<a id="engine-practiceName"></a>

### `practiceName`

来自 `project-ultra`

取得尚未翻译的练习标题。未命名的独立波次返回 undefined。

```ts
export function practiceName(spec: EncounterSpec, index: number): string | undefined;
```

<a id="engine-practiceArena"></a>

### `practiceArena`

来自 `project-ultra`

构造单波或由敌方实际选招生成的联合攻击。

- 参数 `spec`　该场遭遇，包括项目的共享规则。
- 参数 `combat`　本次独占的新战斗。情境会结算指令并改变回合，请勿传入正在进行的剧情战斗。
- 参数 `index`　从 0 开始的练习序号。
- 参数 `parent`　可选的训练实例作用域。传入后由宿主负责推进时钟。

```ts
export function practiceArena(spec: EncounterSpec, combat: Combat, index: number, parent?: GameScope): import("../arena.ts").Arena;
```

## [src/engine/encounter/readout.ts](../src/engine/encounter/readout.ts)

<a id="engine-TensionReadout"></a>

### `TensionReadout`

来自 `project-ultra`

total 为已结算总量，available 为逐条应用预留和即时收入后的余额，cost 只预览，单位为百分比。

```ts
export interface TensionReadout {
  readonly total: number;
  readonly available: number;
  readonly cost: number;
  readonly darkness: boolean;
}
```

<a id="engine-TargetReadout"></a>

### `TargetReadout`

来自 `project-ultra`

选敌或选队友的瞬时状态。index 始终指向原阵列。敌人用实例 ID，队员用原下标字符串。

```ts
export interface TargetReadout {
  readonly side: 'enemy' | 'party';
  readonly id: string;
  readonly index: number;
  readonly actor: number;
  readonly action: Command['kind'];
  readonly hp: number;
  readonly maxHp: number;
  readonly mercy?: number;
  readonly tired?: boolean;
  readonly hpFloor?: number;
  readonly mercyCap?: number;
  readonly stage?: number;
  readonly phases?: number;
  readonly stageTurns?: number;
  readonly phaseMinimum?: number;
  readonly phaseLimit?: number;
  readonly statuses?: readonly Readonly<BattleStatus>[];
}
```

#### `hpFloor`

当前阶段最低生命和最高饶恕值。无阶段限制时省略。

#### `stage`

仅多阶段目标具备。stage 从 0 开始，末阶段也有完成回合计数。

#### `phaseMinimum`

满足路线条件最早需要的回合和自动过关时限。末阶段省略，未设时限则省略 phaseLimit。

#### `statuses`

当前状态快照。无临时效果时省略。

<a id="engine-tensionReadout"></a>

### `tensionReadout`

来自 `project-ultra`

只在有消费明细的页面读选项，避免为了查询 TP 而执行作者的根菜单函数。

```ts
export function tensionReadout(battle: Encounter): TensionReadout;
```

<a id="engine-targetReadout"></a>

### `targetReadout`

来自 `project-ultra`

可传入任意目标行，也可省略并读取光标所指行。没有目标时返回 undefined。

```ts
export function targetReadout(battle: Encounter, option?: Option): TargetReadout | undefined;
```

## [src/engine/encounter/retry.ts](../src/engine/encounter/retry.ts)

<a id="engine-RetryAid"></a>

### `RetryAid`

来自 `project-ultra`

连续战败后由玩家选择的援助，未配置则始终按原难度重试。

```ts
export interface RetryAid {
  after: number;
  hint: string;
  heal?: boolean;
  minimumTP?: number;
  status?: Readonly<BattleStatus>;
}
```

#### `after`

连续失败多少次后开放，至少一次。

#### `hint`

选择前向玩家展示的援助内容，可为翻译键。

#### `heal`

入场时全员恢复至最大生命，包括已倒下的成员。

#### `minimumTP`

入场 TP 下限，范围为 0 到 100。

#### `status`

为入场时存活的每名成员独立附加的状态。

<a id="engine-Retry"></a>

### `Retry`

来自 `project-ultra`

仅记录本次剧情遭遇连续尝试的次数，重读存档会回到初次挑战。

```ts
export interface Retry {
  losses: number;
  assisted?: boolean;
}
```

## [src/engine/encounter/speech.ts](../src/engine/encounter/speech.ts)

<a id="engine-SpeechFrame"></a>

### `SpeechFrame`

来自 `project-ultra`

敌人当前说话的内容。仅包含已经揭示的字素。

```ts
export interface SpeechFrame {
  source: number;
  speaker: string;
  text: string;
  full: string;
  done: boolean;
  page: number;
  pages: number;
  bubble?: string;
  glyphs: readonly Glyph[];
  shown: number;
  clock: number;
  talking: boolean;
  face?: string;
}
```

#### `done`

当前页已显示完毕。page 从零开始，pages 为页数。

## [src/engine/encounter/status.ts](../src/engine/encounter/status.ts)

签名中使用的本地类型

```ts
type Side = 'enemy' | 'party';
type Effects = readonly Readonly<BattleStatus>[];
```

<a id="engine-BattleStatusDelta"></a>

### `BattleStatusDelta`

来自 `project-ultra`

一项临时效果的净变化。id 是效果 ID，unit 是敌人实例 ID、队员 ID 或缺省下标。

```ts
export interface BattleStatusDelta {
  readonly battle: Encounter;
  readonly side: Side;
  readonly index: number;
  readonly unit: string;
  readonly id: string;
  readonly kind: 'add' | 'update' | 'remove';
  readonly previous?: Readonly<BattleStatus>;
  readonly current?: Readonly<BattleStatus>;
}
```

<a id="engine-statusReadout"></a>

### `statusReadout`

来自 `project-ultra`

冻结单位当前的临时效果。无效下标返回空表，查询没有副作用。

```ts
export function statusReadout(battle: Encounter, side: Side, index: number): Effects;
```

## [src/engine/encounter/strategy.ts](../src/engine/encounter/strategy.ts)

<a id="engine-createArena"></a>

### `createArena`

来自 `project-ultra`

在普通、协同与练习波次中使用相同的全队加成。不会改写作者的配置。

```ts
export function createArena(options: ArenaOptions, b: Combat, parent?: GameScope): Arena;
```

<a id="engine-composeWaves"></a>

### `composeWaves`

来自 `project-ultra`

多个来源共享一个碰撞场。第一层提供心形和边框，所有层必须兼容，持续时间取最大值。

```ts
export function composeWaves(spec: EncounterSpec, b: Combat, intents: readonly AttackIntent[], parent?: GameScope): Arena | undefined;
```

## [src/engine/encounter/strikes.ts](../src/engine/encounter/strikes.ts)

<a id="engine-TimingChart"></a>

### `TimingChart`

来自 `project-ultra`

可重排本轮已有攻击者，不能增删成员。pattern 为空时使用逐个计时。

```ts
export interface TimingChart {
  readonly battle: Encounter;
  actors: number[];
  pattern?: AttackPattern;
}
```

<a id="engine-StrikeGrade"></a>

### `StrikeGrade`

来自 `project-ultra`

判定成绩的单次快照。失误时 raw 为零，delta 负值代表提前，单位为秒。

```ts
export interface StrikeGrade {
  readonly battle: Encounter;
  readonly actor: number;
  readonly target: number;
  readonly at: number;
  readonly time: number;
  readonly delta: number;
  readonly raw: number;
  quality: number;
}
```

## [src/engine/encounter/timing.ts](../src/engine/encounter/timing.ts)

<a id="engine-AttackPattern"></a>

### `AttackPattern`

来自 `project-ultra`

全体命中条共享的时间轴，全部时长以秒表示。省略配置时使用独立的逐人判定。

```ts
export interface AttackPattern {
  lead?: number;
  spacing?: number | readonly number[];
  perfect?: number;
  early?: number;
  late?: number;
}
```

#### `lead`

第一条到达靶心的时间，默认 0.975。

#### `spacing`

相邻命中点的间隔，按攻击顺序循环取值。零间隔表示同按一次键。

#### `perfect`

靶心两侧的满伤窗口，默认各 0.04 秒。

#### `early`

最早允许确认的提前量。更早按下不消耗本击，省略时允许立即确认。

#### `late`

晚于靶心多久算失误，默认 0.2 秒。

<a id="engine-StrikeLane"></a>

### `StrikeLane`

来自 `project-ultra`

一根可供播放器绘制的攻击条。at 是所有队员共用时间轴上的绝对时刻。

```ts
export interface StrikeLane {
  actor: number;
  at: number;
  judged?: number;
  quality?: number;
}
```

<a id="engine-AttackTrack"></a>

### `AttackTrack`

来自 `project-ultra`

同时推进多个攻击条。低帧率时逐个结算错过的命中点，单次输入只确认一个时刻。

```ts
export class AttackTrack {
  get scores(): readonly number[];
  constructor(actors: readonly number[], pattern?: AttackPattern);
  get time(): number;
  get lead(): number;
  get early(): number;
  get premature(): boolean;
  get ready(): boolean;
  get perfect(): number;
  get rows(): readonly Readonly<StrikeLane>[];
  get next(): Readonly<StrikeLane> | undefined;
  get meter(): number;
  advance(dt: number, pressed: boolean): readonly Readonly<StrikeLane>[];
}
```

#### `scores`

以队伍下标索引成绩，跳过未参与的成员。

#### `time`

从进入攻击判定开始经过的秒数。

#### `lead`

未命中任何条时仍使用此时间归一化绘制行程。

#### `early`

靶心之前可确认的秒数。

#### `premature`

本次输入是否落在有效区间之前。

#### `ready`

当前该行是否已经进入可确认区间。

#### `perfect`

满伤判定半宽。

#### `rows`

保留已命中的条，以便在剩余行上显示反馈。

#### `next`

下一次判定对应的行。

#### `meter`

旧式单条显示使用的归一化值，0.75 为靶心。

#### `advance`

按时间依次处理超时和确认，返回本步刚完成的各行。

## [src/engine/encounter/transition.ts](../src/engine/encounter/transition.ts)

<a id="engine-WaveTransition"></a>

### `WaveTransition`

来自 `project-ultra`

展开和收回的时长，以秒为单位。省略的部分不占用时间。

```ts
export interface WaveTransition {
  enter?: number;
  exit?: number;
}
```

<a id="engine-WaveFrame"></a>

### `WaveFrame`

来自 `project-ultra`

绘制时的波次进度。open 为 0 时收起，为 1 时展开，只有 active 阶段参与判定。

```ts
export interface WaveFrame {
  phase: 'enter' | 'active' | 'exit';
  open: number;
  span: number;
}
```

#### `span`

未考虑擦弹、提前结束等影响时，含过场的波次总时长。

## [src/engine/encounter/tree.ts](../src/engine/encounter/tree.ts)

<a id="engine-NativeAction"></a>

### `NativeAction`

来自 `project-ultra`

内置指令可以原样插入任意子菜单。

```ts
export type NativeAction = (typeof actions)[number];
```

<a id="engine-CommandContext"></a>

### `CommandContext`

来自 `project-ultra`

当前菜单上下文。path 是从根节点进入当前菜单走过的键列表。

```ts
export interface CommandContext {
  battle: Encounter;
  path: readonly string[];
  actor: number;
}
```

<a id="engine-CommandNode"></a>

### `CommandNode`

来自 `project-ultra`

开放的选项类型。command 复用内置行为，children 打开子菜单，run 执行任意同步动作。

```ts
export interface CommandNode {
  key: string;
  text?: Text;
  hint?: Text;
  icon?: string | readonly string[];
  command?: NativeAction;
  children?: CommandSource;
  visible?: (ctx: CommandContext) => boolean;
  lockHint?: Text;
  disabled?: boolean | ((ctx: CommandContext) => boolean);
  highlight?: boolean | ((ctx: CommandContext) => boolean);
  run?: (ctx: CommandContext) => void;
}
```

#### `lockHint`

入口暂不可用时告知原因，可随命令树变化。

#### `highlight`

返回 true 让图标与提示高亮。省略时继承内置行为，false 关闭。

<a id="engine-CommandEntry"></a>

### `CommandEntry`

来自 `project-ultra`

列表项保留稳定的作者键，翻译、移动和隐藏时不会依赖屏幕编号。

```ts
export type CommandEntry = NativeAction | CommandNode;
```

<a id="engine-CommandSource"></a>

### `CommandSource`

来自 `project-ultra`

动态列表是纯函数，绘制、触摸和键盘使用相同的求值接口。

```ts
export type CommandSource = readonly CommandEntry[] | ((ctx: CommandContext) => readonly CommandEntry[]);
```

<a id="engine-CommandTransform"></a>

### `CommandTransform`

来自 `project-ultra`

插件可追加、过滤、替换或调整任意层的指令。

```ts
export type CommandTransform = (entries: readonly CommandNode[], ctx: CommandContext) => readonly CommandEntry[];
```

<a id="engine-CommandTree"></a>

### `CommandTree`

来自 `project-ultra`

每场战斗独占的指令层集合。对某个选项的修改只在该层作用域内有效。

```ts
export class CommandTree {
  constructor(battle: Encounter);
  patch(apply: CommandTransform, owner?: Lifetime, priority?: number): Cancel;
}
```

#### `patch`

在已有指令之后应用一道变换。注销后即时恢复原菜单。

## [src/engine/encounter/vitals.ts](../src/engine/encounter/vitals.ts)

签名中使用的本地类型

```ts
type Side = VitalsReadout['side'];
```

<a id="engine-VitalsReadout"></a>

### `VitalsReadout`

来自 `project-ultra`

单个实例的不可变逻辑读数。队员读倒地和防御，敌人读饶恕、疲惫、阶段与离场结局。

```ts
export type VitalsReadout = UnitVitals & ({
    readonly side: 'party';
    readonly down: number;
    readonly defending: boolean;
} | {
    readonly side: 'enemy';
    readonly mercy: number;
    readonly tired: boolean;
    readonly stage: number;
    readonly outcome?: Resolution;
});
```

<a id="engine-VitalsChange"></a>

### `VitalsChange`

来自 `project-ultra`

同一单位在两个提交点之间的差值。增援首次追加时没有 previous。

```ts
export interface VitalsChange {
  readonly battle: Encounter;
  readonly previous?: VitalsReadout;
  readonly current: VitalsReadout;
}
```

<a id="engine-vitalsReadout"></a>

### `vitalsReadout`

来自 `project-ultra`

查询战斗的真实逻辑值，动画播放中可能领先于画面。原阵列下标无效时返回 undefined。

```ts
export function vitalsReadout(battle: Encounter, side: Side, index: number): VitalsReadout | undefined;
```

## [src/engine/equipment.ts](../src/engine/equipment.ts)

<a id="engine-Slot"></a>

### `Slot`

来自 `project-ultra`

第二防具槽由项目设置开启。两种防具槽共用物品类型。

```ts
export type Slot = 'weapon' | 'armor' | 'armor2';
```

<a id="engine-Gear"></a>

### `Gear`

来自 `project-ultra`

装备目录条目。count 为初始库存，wearers 可限定能穿戴的角色。

```ts
export interface Gear {
  id?: string;
  name: string;
  hint?: string;
  slot: 'weapon' | 'armor';
  wearers?: readonly MemberRef[];
  attack?: number;
  defense?: number;
  grazeBonus?: GrazeBonus;
  count?: number;
}
```

#### `id`

跨版本稳定编号。启用后所有装备均须提供，不能重复。

<a id="engine-Loadout"></a>

### `Loadout`

来自 `project-ultra`

每一槽位保存目录索引，未佩戴时不保存该键。

```ts
export type Loadout = Partial<Record<Slot, number>>;
```

<a id="engine-gearSlots"></a>

### `gearSlots`

来自 `project-ultra`

可用的槽位，保持武器在前。

```ts
export function gearSlots(armorSlots: 1 | 2): readonly Slot[];
```

## [src/engine/events/activity.ts](../src/engine/events/activity.ts)

<a id="engine-EndReason"></a>

### `EndReason`

来自 `project-ultra`

活动正常结束、被中止、所有者离开或脚本报错。

```ts
export type EndReason = 'done' | 'cancelled' | 'owner' | 'fault';
```

<a id="engine-ActivityInput"></a>

### `ActivityInput`

来自 `project-ultra`

临时互动的逻辑输入。指针位于 768 × 432 画布坐标系。

```ts
export interface ActivityInput {
  activity: Activity;
  dt: number;
  held: ReadonlySet<string>;
  pressed: ReadonlySet<string>;
  pointer?: Point;
}
```

<a id="engine-ActivityOptions"></a>

### `ActivityOptions`

来自 `project-ultra`

宿主逻辑默认暂停。sharedTime 允许普通插件计时和粒子同步前进。

```ts
export interface ActivityOptions {
  id: string;
  duration?: number;
  sharedTime?: boolean;
  start?: (activity: Activity) => void;
  step?: (input: ActivityInput) => void;
  end?: (event: ActivityEnd) => void;
}
```

<a id="engine-ActivityEnd"></a>

### `ActivityEnd`

来自 `project-ultra`

收尾时仍可读取活动时间和任意返回值，scope 内部资源已解除。

```ts
export interface ActivityEnd {
  activity: Activity;
  reason: EndReason;
  value?: unknown;
}
```

<a id="engine-ActivityEvents"></a>

### `ActivityEvents`

来自 `project-ultra`

临时互动拦截点。before 可以取消入栈，input 可以截获当步按键。

```ts
export interface ActivityEvents {
  'activity:before': {
      options: Readonly<ActivityOptions>;
  };
  'activity:enter': {
      activity: Activity;
  };
  'activity:input': ActivityInput;
  'activity:leave': ActivityEnd;
}
```

#### `'activity:before'`

临时活动压入栈前，可阻止它接管输入。

#### `'activity:enter'`

活动已压入栈，启动函数即将执行。

#### `'activity:input'`

独占按键的活动即将处理输入。可修改或跳过本步操作。

#### `'activity:leave'`

活动退出。检查原因和完成时的返回值。

<a id="engine-topActivity"></a>

### `topActivity`

来自 `project-ultra`

当前负责接收临时输入的活动。查询不会触发回调。

```ts
export function topActivity(bus: GameBus): Activity | undefined;
```

<a id="engine-Activity"></a>

### `Activity`

来自 `project-ultra`

独立的本地时钟和资源作用域。上层互动完成后，从原进度恢复。

```ts
export class Activity {
  readonly id: string;
  readonly scope: GameScope;
  constructor(owner: GameScope, options: ActivityOptions);
  after(seconds: number, call: Alarm): import("./lifetime.ts").Cancel;
  rhythm(options: Omit<Rhythm, 'scope'>, call: Alarm): import("./lifetime.ts").Cancel;
  get elapsed(): number;
  get duration(): number;
  get active(): boolean;
  finish(value?: unknown): boolean;
  cancel(): boolean;
}
```

#### `after`

绑定本地时钟的延迟回调，上层活动接管期间暂停。

#### `rhythm`

在本活动内循环触发节拍。

#### `finish`

完成并交回调用者，允许在回调中启动下一个活动。

#### `cancel`

取消当前活动，同一按键不会再次交给下层。

<a id="engine-routeActivity"></a>

### `routeActivity`

来自 `project-ultra`

自定义宿主在处理正常按键前调用。返回 true 表示本步已由栈顶独占。

```ts
export function routeActivity(bus: GameBus, dt: number, held?: ReadonlySet<string>, pressed?: ReadonlySet<string>, pointer?: Point): boolean;
```

## [src/engine/events/bind.ts](../src/engine/events/bind.ts)

<a id="engine-Discover"></a>

### `Discover`

来自 `project-ultra`

由实例仓库提供存量枚举和增量监听。每个实例一份独立 Lifetime，允许对象 ID 在释放后复用。

```ts
export type Discover<T> = (item: T, lifetime: Lifetime) => void;
```

<a id="engine-bindEach"></a>

### `bindEach`

来自 `project-ultra`

同时绑定对象与观察者的生命周期。安装时出错回滚整组，此后新实例出错只撤销对应实例。

- 参数 `owner`　提供时钟、诊断和监听的作用域。
- 参数 `connect`　先注册新对象监听，再遍历当前对象并逐个调用 visit。
- 参数 `install`　在新作用域中注册行为，可额外返回清理函数。
- **返回值**　取消发现过程，释放所有还活着的绑定。

```ts
export function bindEach<M extends object, T>(owner: EventScope<M>, connect: (watch: EventScope<M>, visit: Discover<T>) => void, install: (item: T, scope: EventScope<M>) => void | Cancel): Cancel;
```

## [src/engine/events/bus.ts](../src/engine/events/bus.ts)

<a id="engine-Topic"></a>

### `Topic`

来自 `project-ultra`

可导出给其他插件的强类型通道。名字用于跟踪，身份由实例决定。

```ts
export class Topic<T> {
  readonly name: string;
  readonly payload: T;
  constructor(name: string);
}
```

<a id="engine-EventKey"></a>

### `EventKey`

来自 `project-ultra`

已声明的事件名，或由作者创建的独立通道。

```ts
export type EventKey<M extends object> = Extract<keyof M, string> | Topic<unknown>;
```

<a id="engine-Payload"></a>

### `Payload`

来自 `project-ultra`

从项目事件字典或通道推导载荷。

```ts
export type Payload<M, K> = K extends Topic<infer T> ? T : K extends keyof M ? M[K] : never;
```

<a id="engine-EventTargetId"></a>

### `EventTargetId`

来自 `project-ultra`

目标既可以是稳定的内容标识，也可以是任意对象实例。

```ts
export type EventTargetId = object | string | number;
```

<a id="engine-Signal"></a>

### `Signal`

来自 `project-ultra`

同步拦截上下文。cancel 阻止默认行为，stop 停止向下传递，两者互相独立。

```ts
export class Signal<T> {
  readonly data: T;
  readonly type: string;
  readonly target?: EventTargetId;
  readonly id: number;
  readonly parent?: number;
  readonly time: number;
  constructor(data: T, row: EventRecord, target?: EventTargetId);
  get cancelled(): boolean;
  get reason(): string | undefined;
  get stopped(): boolean;
  cancel(reason?: string): void;
  stop(): void;
}
```

<a id="engine-Listen"></a>

### `Listen`

来自 `project-ultra`

优先级高的先运行，同优先级按注册顺序。过滤成功后才消耗一次性监听和冷却。

```ts
export interface Listen<T> {
  priority?: number;
  target?: EventTargetId;
  when?: (event: Signal<T>) => boolean;
  once?: boolean;
  chance?: number;
  cooldown?: number;
  scope?: Lifetime;
  label?: string;
}
```

<a id="engine-EventBus"></a>

### `EventBus`

来自 `project-ultra`

每局独立的事件总线。emit 同步返回可检查的结果，post 延迟到当前事件链末尾。

```ts
export class EventBus<M extends object = Record<string, unknown>> {
  readonly diagnostics: Diagnostics;
  readonly dice: Dice;
  readonly clock: Timeline;
  restart(seed?: number): void;
  constructor(seed?: number, diagnostics?: Diagnostics);
  wants(key: EventKey<M>): boolean;
  listening(key: EventKey<M>): boolean;
  on<K extends EventKey<M>>(key: K, run: (event: Signal<Payload<M, K>>) => void, options?: Listen<Payload<M, K>>): Cancel;
  observe(run: (event: Signal<unknown>) => void, options?: Listen<unknown>): Cancel;
  get current(): number | undefined;
  causedBy<T>(id: number | undefined, fn: () => T, owner?: string): T;
  emit<K extends EventKey<M>>(key: K, data: Payload<M, K>, target?: EventTargetId): Signal<Payload<M, K>>;
  request<K extends EventKey<M>, R>(key: K, data: Payload<M, K>, apply: (value: Payload<M, K>, signal: Signal<Payload<M, K>>) => R, target?: EventTargetId): R | undefined;
  post<K extends EventKey<M>>(key: K, data: Payload<M, K>, target?: EventTargetId): void;
}
```

#### `restart`

读档时丢弃旧时间轴，清除冷却并恢复随机流，保留注册的规则。

#### `wants`

用在弹体等高频路径，未监听时可省去载荷分配。

#### `listening`

只有直接注册者才请求额外的采样。开启全局跟踪不会改变模拟步数。

#### `on`

仅对后续派发生效。注销立即生效，包括本次尚未轮到的监听器。

#### `observe`

普通监听器之后观察全部事件。可用作外部记录器。

#### `current`

当前派发的编号，可用于把时间轴或跨系统操作与源事件关联。

#### `causedBy`

以给定来源执行一个同步动作，离开时恢复上一层因果关系。

#### `emit`

立即派发，可在上层读取修改过的 data 并检查 cancelled。

#### `request`

同步派发一个可拦截的请求。只有放行后才执行默认动作，其内部事件继承本次请求的编号。

- 参数 `key`　请求名或强类型通道。
- 参数 `data`　拦截器可以在提交前修改的参数。
- 参数 `apply`　接收修改后的参数与原始信号。返回值直接交给调用者，异常向调用者传播。
- 参数 `target`　可按实例、内容 id 或数字索引过滤。
- **返回值**　取消或超过嵌套上限时返回 undefined。需要区分时可让成功动作返回 true。

#### `post`

广度优先派发。若当前没有派发则立即执行。

## [src/engine/events/clock.ts](../src/engine/events/clock.ts)

<a id="engine-Moment"></a>

### `Moment`

来自 `project-ultra`

time 是预定执行的模拟秒数。index 从 0 开始。

```ts
export interface Moment {
  time: number;
  index: number;
  cancel: Cancel;
}
```

<a id="engine-Alarm"></a>

### `Alarm`

来自 `project-ultra`

本次执行完成后可调用 cancel 停止重复。

```ts
export type Alarm = (moment: Moment) => void;
```

<a id="engine-Schedule"></a>

### `Schedule`

来自 `project-ultra`

起点、间隔与次数均相对模拟时钟。省略次数时重复至作用域结束。

```ts
export interface Schedule {
  after?: number;
  interval?: number;
  count?: number;
  scope?: Lifetime;
  label?: string;
  cleanup?: Cancel;
}
```

#### `cleanup`

计时完成、手动取消或时钟重置时恰好执行一次。

<a id="engine-Rhythm"></a>

### `Rhythm`

来自 `project-ultra`

每拍可细分。mask 循环控制音符和休止，count 包括休止步。

```ts
export interface Rhythm extends Omit<Schedule, 'interval'> {
  bpm: number;
  division?: number;
  mask?: readonly boolean[];
}
```

<a id="engine-Timeline"></a>

### `Timeline`

来自 `project-ultra`

独立的模拟时钟。支持稳定排序、暂停、取消、嵌套安排和跨帧补拍。

```ts
export class Timeline {
  readonly diagnostics: Diagnostics;
  constructor(diagnostics?: Diagnostics);
  get advancing(): boolean;
  get time(): number;
  get pending(): number;
  schedule(call: Alarm, options?: Schedule): Cancel;
  rhythm(options: Rhythm, call: Alarm): Cancel;
  reset(time?: number): void;
  advance(dt: number): void;
}
```

#### `schedule`

省略 interval 时为一次性动作。允许零延迟，仍须推进模拟才执行。

#### `rhythm`

以模拟起点为第一拍，连续页切换时不依赖浏览器定时器。

#### `reset`

清空回调并移动到给定时刻。重建存档时不会把旧场景的闭包带入新进度。

#### `advance`

按真实到期时间补发。每步最多处理 4096 次回调，防止零延迟自循环。

## [src/engine/events/delayed.ts](../src/engine/events/delayed.ts)

<a id="engine-DelayedSignal"></a>

### `DelayedSignal`

来自 `project-ultra`

计时单位为模拟秒。count 表示剩余次数，默认一次。相同 id 重新安排时替换旧事件。

```ts
export interface DelayedSignal {
  id: string;
  event: `user:${string}`;
  after: number;
  target?: string | number;
  data?: SaveValue;
  interval?: number;
  count?: number;
}
```

<a id="engine-DelayedSignals"></a>

### `DelayedSignals`

来自 `project-ultra`

使用游戏时钟派发可持久化事件。与临时作用域上的 after、rhythm 共用确定性顺序。

```ts
export class DelayedSignals {
  constructor(owner: GameScope);
  get size(): number;
  remaining(id: string): number | undefined;
  cancel(id: string): boolean;
  set(value: DelayedSignal): Cancel;
  save(): DelayedSignal[];
}
```

#### `size`

待派发的唯一事件数。

#### `remaining`

距下一次派发的秒数，任务不存在时返回 undefined。

#### `cancel`

取消当前版本的事件，未找到时返回 false。

#### `set`

安排事件。返回的取消函数只作用于本次注册，之后的同名任务不受影响。

#### `save`

复制为脱离运行时的快照。同一时间派发的任务保留排队顺序。

## [src/engine/events/diagnostics.ts](../src/engine/events/diagnostics.ts)

<a id="engine-Incident"></a>

### `Incident`

来自 `project-ultra`

一个可定位的错误，不保留对房间、战斗、插件或任意异常对象的引用。

```ts
export interface Incident {
  code: string;
  site: string;
  owner?: string;
  message: string;
  stack?: string;
  event?: number;
  count: number;
}
```

<a id="engine-EventRecord"></a>

### `EventRecord`

来自 `project-ultra`

一次实际派发。parent 可追溯触发它的动作，包括排队和延迟操作。

```ts
export interface EventRecord {
  id: number;
  parent?: number;
  time: number;
  type: string;
  target?: string;
  cancelled?: string;
  listeners: number;
  origin?: string;
}
```

<a id="engine-Diagnostics"></a>

### `Diagnostics`

来自 `project-ultra`

有界的错误与事件历史。生产环境默认不记录高频事件。

```ts
export class Diagnostics {
  report?: (incident: Readonly<Incident>) => void;
  trace(capacity?: number, exclude?: readonly string[]): void;
  get tracing(): boolean;
  traces(name: string): boolean;
  fault(code: string, site: string, error: unknown, owner?: string, event?: number): Readonly<{
      code: string;
      site: string;
      message: string;
      stack: string | undefined;
      owner: string | undefined;
      event: number | undefined;
      count: number;
  }>;
  get issues(): readonly Readonly<Incident>[];
  clear(): void;
  history(): {
      id: number;
      parent?: number;
      time: number;
      type: string;
      target?: string;
      cancelled?: string;
      listeners: number;
      origin?: string;
  }[];
  causes(id: number): EventRecord[];
}
```

#### `report`

可选的外部报告器。报告器自身崩溃时停止调用它。

#### `trace`

启用环形记录。长度为零时禁用。

#### `traces`

调试工具可跳过高频采样，防止关键事件被挤出历史记录。

#### `fault`

追加一条诊断。重复项合并计数，最多保留最近的 64 类。

#### `issues`

最近的问题，按最后发生的顺序排列。

#### `clear`

清除问题与历史，不改变是否启用跟踪。

#### `history`

从旧到新返回跟踪快照。

#### `causes`

从当前记录向前追溯，最早的已知事件在前。环形缓存之外的祖先会自然截断。

## [src/engine/events/dice.ts](../src/engine/events/dice.ts)

<a id="engine-Dice"></a>

### `Dice`

来自 `project-ultra`

给事件、掉落或选招分配独立的确定性随机流。保存 state 即可恢复。

```ts
export class Dice {
  constructor(seed?: number);
  get state(): number;
  set state(seed: number);
  roll(): number;
  chance(probability: number): boolean;
  shuffle<T>(items: readonly T[]): T[];
  pick<T>(choices: readonly T[], weight?: (value: T, index: number) => number): T | undefined;
}
```

#### `roll`

生成区间 [0,1) 内的均匀样本。整数运算符合 JS 的 32 位语义。

#### `chance`

0 和 1 不消耗样本。

#### `shuffle`

返回无放回的洗牌副本，不改原数组。

#### `pick`

按相对权重抽取一个结果。没有正权重时返回 undefined。

## [src/engine/events/flow.ts](../src/engine/events/flow.ts)

<a id="engine-Task"></a>

### `Task`

来自 `project-ultra`

任务在完成时调用 next，提前取消时仅清理 scope。完成或取消后重复调用 next 无效。

```ts
export type Task<M extends object> = (scope: EventScope<M>, next: () => void) => void;
```

<a id="engine-Flow"></a>

### `Flow`

来自 `project-ultra`

任务构造器。可在多处重用同一份任务定义，每次 run 都有独立的游标、监听和时钟。

```ts
export class Flow<M extends object = Record<string, unknown>> {
  constructor(scope: EventScope<M>);
  run(...tasks: Task<M>[]): Cancel;
  act(call: (scope: EventScope<M>) => void): Task<M>;
  delay(seconds: number): Task<M>;
  wait<K extends EventKey<M>>(key: K, when?: (event: Signal<Payload<M, K>>) => boolean): Task<M>;
  series(...tasks: Task<M>[]): Task<M>;
  parallel(...tasks: Task<M>[]): Task<M>;
  race(...tasks: Task<M>[]): Task<M>;
  shuffle(...tasks: Task<M>[]): Task<M>;
  branch(select: (scope: EventScope<M>) => Task<M> | undefined): Task<M>;
}
```

#### `run`

执行给定任务。返回取消整条流程的函数。

#### `act`

同步动作。回调结束时自动执行下一项。

#### `delay`

等待一段模拟时间。

#### `wait`

等待指定信号。可用谓词匹配对象、阶段或特定事件载荷。

#### `series`

逐项执行。连续同步动作由循环执行，不占用递归栈。

#### `parallel`

同时开始，全部完成后继续。

#### `race`

首个完成者获胜并释放其他分支。例如等待按键和超时任选其一。

#### `shuffle`

同一组任务每轮随机排序且不重复。

#### `branch`

在执行瞬间选择下一步，可读取剧情记忆、随机权重和实时对象。

## [src/engine/events/game-events.ts](../src/engine/events/game-events.ts)

<a id="engine-GameBus"></a>

### `GameBus`

来自 `project-ultra`

由同一游戏实例、独立遭遇或地图共享的事件通道。

```ts
export type GameBus = EventBus<GameEvents>;
```

<a id="engine-GameScope"></a>

### `GameScope`

来自 `project-ultra`

游戏事件的有界订阅。

```ts
export type GameScope = EventScope<GameEvents>;
```

<a id="engine-SimulationPhase"></a>

### `SimulationPhase`

来自 `project-ultra`

逻辑步所属场景。扩展的小型活动可以用自定义字符串作为通道名。

```ts
export type SimulationPhase = 'world' | 'battle' | 'arena' | 'practice' | 'dialogue' | 'inventory' | 'scene' | 'result' | 'activity' | `user:${string}`;
```

<a id="engine-advanceTime"></a>

### `advanceTime`

来自 `project-ultra`

一次模拟步只由当前独占输入的子系统推进。不会在静态重绘中调用。

```ts
export function advanceTime(events: GameBus, dt: number, phase: SimulationPhase): void;
```

<a id="engine-GameEvents"></a>

### `GameEvents`

来自 `project-ultra`

公开的同步事件。before 类信号在默认效果之前派发，允许取消或修改参数。

```ts
export interface GameEvents extends AnimationEvents, UtilityEvents, TriggerEvents, StateEvents, CheckpointEvents, LootEvents, CameraEvents, PanelEvents, CampaignEvents, WorldEvents, BattleEvents, ArenaEvents, ParticleEvents, ActivityEvents {
  'simulation:step': {
      dt: number;
      phase: SimulationPhase;
      time: number;
  };
  'game:start': {
      game: Game;
  };
  'locale:change': {
      game: Game;
      locale: string;
      previous: string;
  };
  'game:restore': {
      game: Game;
  };
  'game:dispose': {
      game: Game;
  };
  'plugin:load': {
      id: string;
  };
  'plugin:unload': {
      id: string;
  };
  'memory:change': Change & {
      battle?: Encounter;
  };
  'battle:start': {
      battle: Encounter;
  };
  'battle:retry': {
      battle: Encounter;
      attempt: number;
      assisted: boolean;
  };
  'battle:result': {
      battle: Encounter;
      result: 'won' | 'lost' | 'escaped';
  };
  'battle:closed': {
      game: Game;
      battle: Encounter;
      result: 'won' | 'lost' | 'escaped';
  };
  'battle:dispose': {
      battle: Encounter;
  };
  [key: `user:${string}`]: unknown;
}
```

#### `'simulation:step'`

共享时钟已前进。监听后每个活动模拟步派发一次。

#### `'game:start'`

内容和启动插件就绪，即将激活初始房间。

#### `'locale:change'`

语言已切换。可刷新缓存的排版和文案。

#### `'game:restore'`

存档数据已切换，房间和待恢复的战斗即将激活。

#### `'game:dispose'`

活动战斗已释放，即将清理游戏作用域。

#### `'plugin:load'`

插件安装完成。

#### `'plugin:unload'`

插件即将卸载。此次回调结束后清理插件资源。

#### `'memory:change'`

命名空间内的值已改变。battle 存在时来自战斗草稿。

#### `'battle:start'`

战斗配置就绪，各敌人即将入场。

#### `'battle:retry'`

即将以当前检查点重试，可拦截本次重开。

#### `'battle:result'`

剧情战斗结果已确认。此时仍可写入待提交的战斗记忆。

#### `'battle:closed'`

旧战斗已释放，地图对白或探索已恢复。

#### `'battle:dispose'`

战斗即将释放。独立练习和重试替换也会触发。

#### `constructor`

给纯数据剧本或跨插件约定的开放通道。

## [src/engine/events/lifetime.ts](../src/engine/events/lifetime.ts)

<a id="engine-Cancel"></a>

### `Cancel`

来自 `project-ultra`

提前结束监听、计时或资源占用。可重复调用。

```ts
export type Cancel = () => void;
```

<a id="engine-Lifetime"></a>

### `Lifetime`

来自 `project-ultra`

一组拥有共同生命周期的资源。任一父作用域结束时自动结束。

```ts
export class Lifetime {
  readonly owner: string;
  readonly diagnostics: Diagnostics;
  constructor(owner: string, diagnostics?: Diagnostics, ...parents: Lifetime[]);
  get disposed(): boolean;
  get size(): number;
  own(release: Cancel): Cancel;
  dispose(): void;
}
```

#### `disposed`

已经释放的作用域不会再次注册资源。

#### `size`

当前持有的撤销操作数，便于验证退出场景时没有泄漏。

#### `own`

收纳一项撤销操作，返回提前执行并移除该操作的函数。

#### `dispose`

按相反的注册顺序释放所有资源。某项释放失败不影响其余资源。

## [src/engine/events/memory.ts](../src/engine/events/memory.ts)

<a id="engine-SaveValue"></a>

### `SaveValue`

来自 `project-ultra`

有限数、字符串、布尔值、空值及其数组或普通对象。

```ts
export type SaveValue = null | boolean | number | string | readonly SaveValue[] | {
    readonly [key: string]: SaveValue;
};
```

<a id="engine-MemorySave"></a>

### `MemorySave`

来自 `project-ultra`

第一层为插件或系统名，第二层为对象名或自定义键。

```ts
export type MemorySave = Record<string, Record<string, SaveValue>>;
```

<a id="engine-Change"></a>

### `Change`

来自 `project-ultra`

已提交的状态变更，缺失的值代表该键不存在。

```ts
export interface Change {
  space: string;
  key: string;
  before?: SaveValue;
  value?: SaveValue;
}
```

<a id="engine-copyValue"></a>

### `copyValue`

来自 `project-ultra`

检查并复制原始 JSON 数据，拒绝循环、稀疏数组、访问器和会被静默转成 null 的值。

```ts
export function copyValue(input: unknown): SaveValue;
```

<a id="engine-MemorySpace"></a>

### `MemorySpace`

来自 `project-ultra`

同一存档内某个名字空间的视图。读取与写入均复制数据，外部突变不会越过检查点。

```ts
export interface MemorySpace {
  has(key: string): boolean;
  get(key: string): SaveValue | undefined;
  set(key: string, value: SaveValue): void;
  delete(key: string): boolean;
  keys(): string[];
}
```

<a id="engine-Memory"></a>

### `Memory`

来自 `project-ultra`

脚本记忆。通过 fork 创建战斗草稿，提交时整体替换所有名字空间。

```ts
export class Memory {
  get revision(): number;
  constructor(notify?: (change: Change) => void);
  get empty(): boolean;
  space(name: string): MemorySpace;
  save(): MemorySave;
  load(data: unknown): void;
  replace(snapshot: Memory): void;
  fork(notify?: (change: Change) => void): Memory;
}
```

#### `revision`

内容或快照改变后单调递增，供地形和其他条件缓存失效。

#### `space`

保留此视图是安全的。读档和回滚会透明切换其底层数据。

#### `save`

独立的可序列化快照。

#### `load`

原子加载。失败时抛出，保留此前状态。

#### `replace`

用独立的键表替换当前内容。只在内部共享不会被原地修改的值。

## [src/engine/events/pipeline.ts](../src/engine/events/pipeline.ts)

<a id="engine-Transform"></a>

### `Transform`

来自 `project-ultra`

函数取得前一层的结果，返回一个新值。不要就地改写输入或在采样时推进游戏。

```ts
export type Transform<T, C> = (input: Readonly<T>, context: Readonly<C>) => T;
```

<a id="engine-Pipeline"></a>

### `Pipeline`

来自 `project-ultra`

高优先级最后覆盖，平级按注册顺序。某层失败时保留上一层的有效结果。

```ts
export class Pipeline<T, C = void> {
  constructor(life: Lifetime, name: string, validate?: (output: T) => void);
  get size(): number;
  patch(apply: Transform<T, C>, owner?: Lifetime, priority?: number): Cancel;
  sample(value: T, context: C): T;
}
```

#### `patch`

宿主或贡献者任意一方退出都会移除本层。

#### `sample`

从新的初值求值，不积累上一帧的结果。

## [src/engine/events/query.ts](../src/engine/events/query.ts)

<a id="engine-QueryTriggers"></a>

### `QueryTriggers`

来自 `project-ultra`

只在指定事件上刷新。省略 on 时由作者显式调用 refresh。

```ts
export interface QueryTriggers<M extends object> {
  name?: string;
  on?: readonly EventKey<M>[];
  priority?: number;
}
```

<a id="engine-Query"></a>

### `Query`

来自 `project-ultra`

查询应纯读数据。key 的标识在同一份结果中必须唯一。

```ts
export interface Query<M extends object, T, K> extends QueryTriggers<M> {
  select: () => Iterable<T>;
  key: (value: T) => K;
}
```

<a id="engine-Match"></a>

### `Match`

来自 `project-ultra`

同一键只安装一次。需要最新值时读取 current，避免在安装时解构并持有早期值。

```ts
export interface Match<T, K> {
  readonly key: K;
  readonly current: T;
}
```

<a id="engine-Binding"></a>

### `Binding`

来自 `project-ultra`

查询控制器。离开负责此次查询的作用域后，刷新和重复释放均无效。

```ts
export interface Binding {
  readonly size: number;
  readonly disposed: boolean;
  refresh: () => void;
  dispose: Cancel;
}
```

<a id="engine-bindQuery"></a>

### `bindQuery`

来自 `project-ultra`

对结果集合求差，先释放离开的键，再按查询次序安装新成员。保留成员的计时器不会重置。

- 参数 `owner`　持有监听和成员作用域的插件、房间、波次或任意上层作用域。
- 参数 `query`　触发刷新的一组信号、成员选择函数和稳定键函数。
- 参数 `install`　每次成员进入调用一次，可返回清理函数。回调引起的新刷新合并到下一批。
- **返回值**　控制器，可随时读取活跃数、手动刷新或整体释放。

```ts
export function bindQuery<M extends object, T, K>(owner: EventScope<M>, query: Query<M, T, K>, install: (member: Match<T, K>, scope: EventScope<M>) => void | Cancel): Binding;
```

<a id="engine-bindWhen"></a>

### `bindWhen`

来自 `project-ultra`

让一组效果只在条件成立期间生效。条件保持为真不会反复安装，重新成立时使用新作用域。

- 参数 `owner`　上层作用域，结束时无条件回收。
- 参数 `rule`　初次安装及指定事件到达时执行同步条件。
- 参数 `install`　条件从不成立变为成立时执行，可返回清理函数。

```ts
export function bindWhen<M extends object>(owner: EventScope<M>, rule: QueryTriggers<M> & {
    when: () => boolean;
}, install: (scope: EventScope<M>) => void | Cancel): Binding;
```

## [src/engine/events/scope.ts](../src/engine/events/scope.ts)

<a id="engine-EventScope"></a>

### `EventScope`

来自 `project-ultra`

把订阅、计时器和任意清理函数绑定到作用域。fork 可额外绑定其他所有者。

```ts
export class EventScope<M extends object = Record<string, unknown>> extends Lifetime {
  readonly events: EventBus<M>;
  constructor(events: EventBus<M>, owner: string, ...parents: Lifetime[]);
  fork(...parents: Lifetime[]): EventScope<M>;
  on<K extends EventKey<M>>(key: K, run: (event: Signal<Payload<M, K>>) => void, options?: Omit<Listen<Payload<M, K>>, 'scope'>): Cancel;
  emit<K extends EventKey<M>>(key: K, data: Payload<M, K>, target?: EventTargetId): Signal<Payload<M, K>>;
  request<K extends EventKey<M>, R>(key: K, data: Payload<M, K>, apply: (value: Payload<M, K>, signal: Signal<Payload<M, K>>) => R, target?: EventTargetId): R | undefined;
  schedule(call: Alarm, options?: Omit<Schedule, 'scope'>): Cancel;
  after(seconds: number, call: Alarm): Cancel;
  every(seconds: number, call: Alarm, count?: number): Cancel;
  rhythm(options: Omit<Rhythm, 'scope'>, call: Alarm): Cancel;
}
```

#### `request`

提交可拦截的请求。拦截期间作用域若被释放，默认动作也会撤销。

#### `schedule`

安排回调。记录父事件，触发时仍然可以定位到发起它的动作。

## [src/engine/exchange.ts](../src/engine/exchange.ts)

签名中使用的本地类型

```ts
type ResolvedLine = Required<ResourceLine<number>>;
```

<a id="engine-ResourceLine"></a>

### `ResourceLine`

来自 `project-ultra`

目录可以引用稳定编号，也能沿用旧工程的下标。金币单独计数。

```ts
export type ResourceLine<K extends number | string = number | string> = {
    readonly item: K;
    readonly count?: number;
} | {
    readonly gear: K;
    readonly count?: number;
} | {
    readonly gold: number;
};
```

<a id="engine-Exchange"></a>

### `Exchange`

来自 `project-ultra`

多项对多项的有序交换。只消耗随身物、未穿戴装备和金币。

```ts
export interface Exchange {
  pay?: readonly ResourceLine[];
  receive?: readonly ResourceLine[];
  defer?: boolean;
}
```

#### `defer`

明确允许未装下的产物进入待领。默认整笔回退。

<a id="engine-ExchangeReceipt"></a>

### `ExchangeReceipt`

来自 `project-ultra`

交易事件所见的不可变清单，数量已补齐。placements 与 receive 中的物品按出现顺序对应。

```ts
export interface ExchangeReceipt {
  readonly pay: readonly ResolvedLine[];
  readonly receive: readonly ResolvedLine[];
  readonly placements: readonly ItemPlacement[];
  readonly defer: boolean;
}
```

## [src/engine/fields.ts](../src/engine/fields.ts)

<a id="engine-TextFields"></a>

### `TextFields`

来自 `project-ultra`

变量名使用字母、数字、下划线、短横线或点号。值为普通文本或有限数字。

```ts
export type TextFields = Readonly<Record<string, string | number>>;
```

<a id="engine-fieldDefaults"></a>

### `fieldDefaults`

来自 `project-ultra`

取出所有变量的静态缺省文字。保留普通插值与演出标记。

```ts
export function fieldDefaults(text: string): string;
```

## [src/engine/game.ts](../src/engine/game.ts)

<a id="engine-Project"></a>

### `Project`

来自 `project-ultra`

游戏内容入口。id 应随不兼容的存档格式一起升级。

```ts
export interface Project extends CampaignOptions {
  id: string;
  migrations?: readonly Migration[];
  locale?: string;
  locales?: Catalog;
  plugins?: readonly Plugin[];
  seed?: number;
  battleRules?: BattleRules;
  recruits?: Recruits;
  rooms: Room[];
  prefabs?: Prefabs;
  heroes: Hero[];
  items: Item[];
  encounters: Record<string, EncounterSpec>;
}
```

#### `migrations`

发布后只能向末尾追加迁移函数，已有步骤的序号保持稳定。

#### `locale`

默认与备选语言，默认 zh-CN。

#### `locales`

作者词典。角色名、对白、物品等字符串均可写作

#### `plugins`

由宿主选择并加载的受信任插件。

#### `seed`

游戏事件的随机种子，弹幕仍使用自己的种子。

<a id="engine-GameRole"></a>

### `GameRole`

来自 `project-ultra`

区分剧情、地图试跑、独立战斗和普通训练。录制的回放保持自己的输入与脚本。

```ts
export type GameRole = 'story' | 'playtest' | 'trial' | 'practice';
```

<a id="engine-GameOptions"></a>

### `GameOptions`

来自 `project-ultra`

宿主可追加仅在本次运行中生效的扩展，不会更改项目或存档。

```ts
export interface GameOptions {
  role?: GameRole;
  storage?: CheckpointStore;
  extensions?: readonly Plugin[];
}
```

#### `storage`

可选的同步存储。浏览器适配器可在创建后再绑定。

<a id="engine-Game"></a>

### `Game`

来自 `project-ultra`

编排探索、剧情遭遇和资源继承。不读取 DOM 或本地存储。

```ts
export class Game extends Campaign {
  readonly role: GameRole;
  get arenas(): readonly Arena[];
  get battles(): readonly Encounter[];
  readonly loot: Loot;
  readonly checkpoints: Checkpoints;
  readonly world: World;
  readonly events: EventBus<GameEvents>;
  readonly scope: EventScope<GameEvents>;
  readonly plugins: PluginHost;
  readonly panels: ReturnType<typeof panelPipeline>;
  readonly memory: Memory;
  readonly timers: DelayedSignals;
  readonly project: Project;
  readonly i18n: I18n;
  battle?: Encounter;
  constructor(project: Project, notify?: FeedbackSink, i18n?: I18n, options?: GameOptions);
  dispose(): void;
  get diagnostics(): import("./index.ts").Diagnostics;
  awardOnce(flag: string, reward: Reward, options?: AwardOptions): boolean;
  get recruits(): import("./recruits.ts").RecruitEntry[];
  get shop(): import("./campaign.ts").Shop | undefined;
  closeShop(): boolean;
  encounter(id: string, retry?: Retry): Encounter;
  retry(assisted?: boolean): boolean;
  step(dt: number, held: ReadonlySet<string>, pressed: ReadonlySet<string>, pointer?: Point): "won" | "lost" | "escaped" | undefined;
  save(): GameSave;
  restore(data: unknown): boolean;
}
```

#### `arenas`

当前实例拥有的战场，包括训练和手动创建的局部战场。已撤销的作用域不会返回。

#### `battles`

取得尚未释放的遭遇，供运行中加载的插件接管已有实例。

#### `loot`

拾取物件时合并对象移除和奖励事务。

#### `checkpoints`

存档点与外壳共同使用的存储服务。

#### `panels`

非战斗页面的组合规则。默认运行器在输入与绘制时以相同上下文求值。

#### `timers`

可跨房间与存档的延迟信号。战斗中读写使用当前尝试的队列。

#### `constructor`

由纯内容配置创建游戏；多个实例间不共享进度。

#### `dispose`

撤销游戏、战斗与插件的所有临时资源。

#### `diagnostics`

游戏自有的错误与事件历史。

#### `awardOnce`

按世界标记发放一次性奖励。标记随普通存档保留。

先通过背包交易的校验，再提交标记。任一步被拦截或标记被改写，都不会发放奖励。
- **返回值**　仅当本次成功领取时为 true。

#### `recruits`

所有物种的累计招募进度。

#### `shop`

由当前对话打开的商店。

#### `closeShop`

离店后执行本句奖励并恢复剧情。

#### `encounter`

根据遭遇 ID 实例化独立的战斗，可用于训练或剧情触发。

#### `retry`

失败后在原剧情游标就地重新挑战，战败时的道具消耗和状态全部丢弃。

- 参数 `assisted`　是否请求作者定义的援助。未开放时返回 false，保留战败界面。

#### `step`

更新当前场景。胜利带回 HP 和物品数量，失败退回战前状态。

- **返回值**　回到地图时报告战斗结果。

#### `save`

返回可 JSON 序列化的存档。战斗中保存的是战前检查点。

#### `restore`

验证存档并载入。失败时保留原状态，不接受其他项目的数据。

## [src/engine/i18n.ts](../src/engine/i18n.ts)

签名中使用的本地类型

```ts
type Switch = (locale: string, previous: string) => void;
```

<a id="engine-Text"></a>

### `Text`

来自 `project-ultra`

可翻译的文本。普通字符串按原文显示，@键名 延迟翻译，@@ 表示字面量

```ts
export type Text = string | Message;
```

<a id="engine-Message"></a>

### `Message`

来自 `project-ultra`

支持嵌套消息。values.count 是可选的基数词复数选择器。

```ts
export interface Message {
  key: string;
  values?: Readonly<Record<string, Text | number>>;
}
```

<a id="engine-Plural"></a>

### `Plural`

来自 `project-ultra`

复数词条遵循 Unicode CLDR，缺少对应类别时使用 other。

```ts
export type Plural = Readonly<Partial<Record<Intl.LDMLPluralRule, string>> & {
    other: string;
}>;
```

<a id="engine-Dictionary"></a>

### `Dictionary`

来自 `project-ultra`

一种语言的平铺词典，键名允许用点号分组。

```ts
export type Dictionary = Readonly<Record<string, string | Plural>>;
```

<a id="engine-Catalog"></a>

### `Catalog`

来自 `project-ultra`

以 BCP 47 语言标记索引的语言包。

```ts
export type Catalog = Readonly<Record<string, Dictionary>>;
```

<a id="engine-matchLocale"></a>

### `matchLocale`

来自 `project-ultra`

在已提供的语言中匹配首个支持的偏好，支持区域与书写系统回退。

- 参数 `available`　可用的 BCP 47 标记，通常来自项目词典。
- 参数 `preferred`　按优先级排列的语言偏好，可包含空值、下划线和区域标记。
- **返回值**　规范化后的语言标记。全部未命中时返回第一种有效语言。

```ts
export function matchLocale(available: readonly string[], ...preferred: (string | null | undefined)[]): string | undefined;
```

<a id="engine-I18n"></a>

### `I18n`

来自 `project-ultra`

每个游戏独立的词典。按完整语言标记、书写系统、主语言、备选语言、简中顺序查询。

只替换已有变量，不执行模板代码。翻译与剧本状态分开，切换时不重放奖励或遭遇。

```ts
export class I18n {
  constructor(locale?: string, ...packs: (Catalog | undefined)[]);
  get locale(): string;
  get locales(): string[];
  get overlayLocales(): string[];
  get version(): number;
  add(pack: Catalog): this;
  overlay(pack: Catalog, owner: Lifetime, priority?: number): Cancel;
  onLanguage(owner: Lifetime, receive: Switch): Cancel;
  dictionary(locale?: string, includeOverlays?: boolean): Dictionary | undefined;
  replace(locale: string, dictionary: Dictionary | undefined): this;
  use(locale: string): boolean;
  bindFields(owner: Lifetime, priority?: number): (values: TextFields) => void;
  resolve(value: Text): string;
  t(key: string, values?: Message['values']): string;
}
```

#### `constructor`

按从左到右的优先级叠加语言包。首个语言标记也是项目的备选语言。

#### `locale`

当前请求的语言标记。

#### `locales`

当前可用的所有语言。

#### `overlayLocales`

所有临时扩展提供的语种。宿主可与项目的语言清单合并。

#### `version`

加载语言包、切换语言或改变可见的文本变量时递增，可用于清除排版缓存。

#### `add`

载入或覆盖部分词条。非法语言标记将被忽略。

#### `overlay`

可撤销的临时翻译层。优先级越高越晚生效。基础词典的修改在卸载后仍保留。

#### `onLanguage`

仅在语言标记改变时通知。回调期间不能再次切换语言。

#### `dictionary`

导出一个语言的基础词典。传入 true 包含临时覆盖，不混入回退语言。

#### `replace`

替换一种语言的整份词典。传入 undefined 移除该语言并重新计算回退顺序。

#### `use`

切换显示语言，非法标记返回 false 且保持原状。

#### `bindFields`

绑定可替换的文本变量层。写成 {bind:key.ok=Z}，未赋值时显示 Z。

- 参数 `owner`　层的有效期，释放后恢复下层。回收后写入无效。
- 参数 `priority`　数值较高者优先，同级取后注册的层。普通 {name} 插值不受影响。
- **返回值**　整层更新函数。空对象清空本层，非法值将使整次更新失败。

#### `resolve`

翻译文本或消息引用。未提供的参数及打字机标签保持原样。

#### `t`

按键翻译，缺少词条时返回键名便于作者定位。

## [src/engine/input.ts](../src/engine/input.ts)

<a id="engine-Input"></a>

### `Input`

来自 `project-ultra`

将物理按键和多点触控统一为游戏动作，按逻辑步消费。

```ts
export class Input {
  readonly held: Set<string>;
  readonly pressed: Set<string>;
  constructor(onGesture: () => void);
  suspend(value: boolean): void;
  lock(): () => void;
  bindKey(code: string, action: string | null): () => void;
  bindControls(bindings: InputBindings, priority?: number): () => void;
  useDevice(device: InputDevice): void;
  get bindingVersion(): number;
  get device(): InputDevice;
  keyFor(action: string): string | undefined;
  buttonFor(action: string): number | undefined;
  interceptStroke(owner: Lifetime, read: (stroke: InputStroke) => boolean): import("./index.ts").Cancel;
  set(source: string, action?: string): void;
  poll(dt: number, menu?: boolean): void;
  bindPad(pad: HTMLElement, read?: PadMapping, end?: (pointerId: number) => void): () => void;
  bindButton(button: HTMLElement, action: string): void;
  tap(action: string, device?: InputDevice): void;
  endStep(): void;
  clear(): void;
  dispose(): void;
}
```

#### `held`

仍有至少一个输入源按住的动作。

#### `pressed`

本步新触发的动作，包括两帧之间按下又松开的短按。

#### `constructor`

监听键盘和焦点变化。卸载游戏时调用 dispose。

- 参数 `onGesture`　在手势事件内同步执行的回调，可用于激活音频。

#### `suspend`

对话框打开时隔离所有输入，关闭时不补发按住的按钮。

#### `lock`

独立占用输入。只有所有持有者归还并且 suspend(false) 后才接收新操作。

- **返回值**　可重复调用的归还函数。关窗时仍按着的手柄按钮须松开后再按。

#### `bindKey`

为本实例覆盖一个 KeyboardEvent.code，null 禁用。后绑定者优先。

- **返回值**　可重复调用的解除函数，支持按任意顺序移除。覆盖按住的键会松开旧动作。

#### `bindControls`

一次启用一组键盘与手柄映射。优先级高者生效，同级时新层优先。返回可重复调用的撤销函数。

玩家偏好可放在负优先级。已按住的位置切换动作后，需松开再按。无效映射不会部分应用。

#### `useDevice`

让界面跟随最近操作的设备。用于直接点击场景、选择器等没有对应动作的输入。

- 参数 `device`　真实的输入来源。不产生按键，不改变原有的按住、连发、松开状态。

#### `bindingVersion`

用于设备提示缓存。输入来源切换或键位层更新时递增，长按与脚本输入不刷新。

#### `device`

最近一次发出动作或被宿主选中的设备。长按、松开和连接新设备不改变提示。

#### `keyFor`

当前动作的首选键盘位置，优先读取临时覆盖。

#### `buttonFor`

当前动作的首选标准手柄按钮。0 是有效下标，未指定时为 undefined。

#### `interceptStroke`

仅在改键窗口打开时接管键盘和标准手柄的实体按下沿。最近安装的回调返回 true 表示消费。

不传原始文本、系统组合键、编辑框输入、摇杆或长按重复。异常会记入作用域诊断并移除此回调。

#### `set`

接收自制控制器。source 是物理按键标识，省略 action 释放按键。

#### `poll`

每个逻辑步开始时调用。失去窗口焦点或系统不允许时禁用手柄轮询。

#### `bindPad`

绑定可同时控制两个动作的触控区域，允许多个指针和按钮并用。

- 参数 `pad`　设置了 touch-action: none 的区域。同一元素重绑时会先松开原动作。
- 参数 `read`　默认支持死区和斜向。可按面板尺寸、位置和设备类型自定动作名。
- 参数 `end`　每个指针结束时回收其可视状态。松手、失焦、取消、换绑和卸载均调用一次。
- **返回值**　解除这一次绑定。重复调用和提前松开都不会影响其它设备。

#### `bindButton`

将按钮绑定到动作。指针移出后仍可松开，支持方向和操作键同时按住。

- 参数 `button`　触控按钮，建议设置 CSS 属性 touch-action 为 none。
- 参数 `action`　动作名，如 up、ok 或 back。

#### `tap`

触发一次即时动作，不改变长按状态。

- 参数 `action`　要发送的游戏动作。
- 参数 `device`　实际输入来源。脚本触发时省略，保留当前设备的键位提示。

#### `endStep`

每个逻辑步结束时调用，保留仍在按住的动作。

#### `clear`

清空全部输入状态，防止失焦或切换场景时持续移动。

#### `dispose`

解除所有键盘、触控及焦点监听，并清空状态。

## [src/engine/locales/index.ts](../src/engine/locales/index.ts)

<a id="engine-engineMessages"></a>

### `engineMessages`

来自 `project-ultra`

可在项目语言包中覆盖任何键。

<details>
<summary>展开完整声明</summary>

```ts
export const engineMessages: {
    'zh-CN': {
        "cmd.attack": string;
        "cmd.act": string;
        "cmd.magic": string;
        "cmd.item": string;
        "cmd.spare": string;
        "cmd.defend": string;
        "hint.attack": string;
        "hint.act": string;
        "hint.magic": string;
        "hint.item": string;
        "hint.spare": string;
        "hint.defend": string;
        "hint.enemy": string;
        "hint.mercy": string;
        "hint.heal": string;
        "hint.damage": string;
        "hint.stock": string;
        "error.options": string;
        "error.plan": string;
        "log.recover": string;
        "log.heal": string;
        "log.full": string;
        "log.defend": string;
        "log.gone": string;
        "log.consider": string;
        "log.refuse": string;
        "log.spare": string;
        "log.attack": string;
        "log.outcome": string;
        "log.mercy": string;
        "error.team": string;
        "hint.team": string;
        "log.miss": string;
        "log.dodge": string;
        "log.pacify": string;
        "log.unavailable": string;
        "log.noEffect": string;
        "log.sealed": string;
        "hint.seal.spare": string;
        "hint.seal.pacify": string;
        "hint.seal.peace": string;
        "log.awake": string;
        "log.freeze": string;
        "log.party": string;
        "log.affect": string;
        "log.area": string;
        "hint.pacify": string;
        "hint.fatigue": string;
        "hint.tired": string;
        "hint.all": string;
        "hint.freeze": string;
        "error.locked": string;
        "hint.stockCount": string;
        "hint.cleanse": string;
        "hint.revive": string;
        "log.restoreTP": string;
        "log.onlyTP": string;
        "error.action": string;
        "hint.ifPerfect": string;
        "hint.projected": string;
        "hint.phase": string;
        "hint.phaseWait": {
            other: string;
        };
        "hint.phaseLimit": {
            other: string;
        };
        "hint.duration": {
            other: string;
        };
        "hint.sustain": string;
        "hint.shield": string;
        "hint.regen": string;
        "hint.power": string;
        "hint.defense": string;
        "hint.awake": string;
        "hint.pause": string;
        "hint.limit.spare": string;
        "hint.limit.pacify": string;
        "hint.limit.peace": string;
        "hint.phaseRange": string;
        "hint.phaseAfter": {
            other: string;
        };
        "error.needTP": string;
        "error.sequence": string;
        "error.busy": string;
        "error.down": string;
        "error.reserve": string;
        "error.missing": string;
        "hint.apply": string;
        "hint.dispel": string;
        "hint.support": string;
        "hint.healAll": string;
    };
    en: {
        "cmd.attack": string;
        "cmd.act": string;
        "cmd.magic": string;
        "cmd.item": string;
        "cmd.spare": string;
        "cmd.defend": string;
        "hint.attack": string;
        "hint.act": string;
        "hint.magic": string;
        "hint.item": string;
        "hint.spare": string;
        "hint.defend": string;
        "hint.enemy": string;
        "hint.mercy": string;
        "hint.heal": string;
        "hint.damage": string;
        "hint.stock": string;
        "error.options": string;
        "error.plan": string;
        "log.recover": string;
        "log.heal": string;
        "log.full": string;
        "log.defend": string;
        "log.gone": string;
        "log.consider": string;
        "log.refuse": string;
        "log.spare": string;
        "log.attack": string;
        "log.outcome": string;
        "log.mercy": string;
        "error.team": string;
        "hint.team": string;
        "log.miss": string;
        "log.dodge": string;
        "log.pacify": string;
        "log.unavailable": string;
        "log.noEffect": string;
        "log.sealed": string;
        "hint.seal.spare": string;
        "hint.seal.pacify": string;
        "hint.seal.peace": string;
        "log.awake": string;
        "log.freeze": string;
        "log.party": string;
        "log.affect": string;
        "log.area": string;
        "hint.pacify": string;
        "hint.fatigue": string;
        "hint.tired": string;
        "hint.all": string;
        "hint.freeze": string;
        "error.locked": string;
        "hint.stockCount": string;
        "hint.cleanse": string;
        "hint.revive": string;
        "log.restoreTP": string;
        "log.onlyTP": string;
        "error.action": string;
        "hint.ifPerfect": string;
        "hint.projected": string;
        "hint.phase": string;
        "hint.phaseWait": {
            one: string;
            other: string;
        };
        "hint.phaseLimit": {
            one: string;
            other: string;
        };
        "hint.duration": {
            one: string;
            other: string;
        };
        "hint.sustain": string;
        "hint.shield": string;
        "hint.regen": string;
        "hint.power": string;
        "hint.defense": string;
        "hint.awake": string;
        "hint.pause": string;
        "hint.limit.spare": string;
        "hint.limit.pacify": string;
        "hint.limit.peace": string;
        "hint.phaseRange": string;
        "hint.phaseAfter": {
            one: string;
            other: string;
        };
        "error.needTP": string;
        "error.sequence": string;
        "error.busy": string;
        "error.down": string;
        "error.reserve": string;
        "error.missing": string;
        "hint.apply": string;
        "hint.dispel": string;
        "hint.support": string;
        "hint.healAll": string;
    };
    ja: {
        "cmd.attack": string;
        "cmd.act": string;
        "cmd.magic": string;
        "cmd.item": string;
        "cmd.spare": string;
        "cmd.defend": string;
        "hint.attack": string;
        "hint.act": string;
        "hint.magic": string;
        "hint.item": string;
        "hint.spare": string;
        "hint.defend": string;
        "hint.enemy": string;
        "hint.mercy": string;
        "hint.heal": string;
        "hint.damage": string;
        "hint.stock": string;
        "error.options": string;
        "error.plan": string;
        "log.recover": string;
        "log.heal": string;
        "log.full": string;
        "log.defend": string;
        "log.gone": string;
        "log.consider": string;
        "log.refuse": string;
        "log.spare": string;
        "log.attack": string;
        "log.outcome": string;
        "log.mercy": string;
        "error.team": string;
        "hint.team": string;
        "log.miss": string;
        "log.dodge": string;
        "log.pacify": string;
        "log.unavailable": string;
        "log.noEffect": string;
        "log.sealed": string;
        "hint.seal.spare": string;
        "hint.seal.pacify": string;
        "hint.seal.peace": string;
        "log.awake": string;
        "log.freeze": string;
        "log.party": string;
        "log.affect": string;
        "log.area": string;
        "hint.pacify": string;
        "hint.fatigue": string;
        "hint.tired": string;
        "hint.all": string;
        "hint.freeze": string;
        "error.locked": string;
        "hint.stockCount": string;
        "hint.cleanse": string;
        "hint.revive": string;
        "log.restoreTP": string;
        "log.onlyTP": string;
        "error.action": string;
        "hint.ifPerfect": string;
        "hint.projected": string;
        "hint.phase": string;
        "hint.phaseWait": {
            other: string;
        };
        "hint.phaseLimit": {
            other: string;
        };
        "hint.duration": {
            other: string;
        };
        "hint.sustain": string;
        "hint.shield": string;
        "hint.regen": string;
        "hint.power": string;
        "hint.defense": string;
        "hint.awake": string;
        "hint.pause": string;
        "hint.limit.spare": string;
        "hint.limit.pacify": string;
        "hint.limit.peace": string;
        "hint.phaseRange": string;
        "hint.phaseAfter": {
            other: string;
        };
        "error.needTP": string;
        "error.sequence": string;
        "error.busy": string;
        "error.down": string;
        "error.reserve": string;
        "error.missing": string;
        "hint.apply": string;
        "hint.dispel": string;
        "hint.support": string;
        "hint.healAll": string;
    };
};
```

</details>

## [src/engine/logic/edge.ts](../src/engine/logic/edge.ts)

<a id="engine-TriggerTiming"></a>

### `TriggerTiming`

来自 `project-ultra`

true 持续 rise 秒才成立，false 持续 fall 秒才解除。period 为 0 时不重复。

```ts
export interface TriggerTiming {
  rise?: number;
  fall?: number;
  period?: number;
}
```

<a id="engine-TriggerState"></a>

### `TriggerState`

来自 `project-ultra`

每条规则独立的接通状态、确认中时长、接通时长与累计接通次数。

```ts
export type TriggerState = {
    active: boolean;
    pending: number;
    age: number;
    visits: number;
};
```

<a id="engine-TriggerEdge"></a>

### `TriggerEdge`

来自 `project-ultra`

跨越多次周期时合并为一个 pulse，通过 count 和 index 还原节拍，避免丢帧时回调风暴。

```ts
export type TriggerEdge = Readonly<{
    group: string;
    id: string;
    phase: 'enter' | 'pulse' | 'leave';
    age: number;
    visits: number;
    index: number;
    count: number;
}>;
```

## [src/engine/logic/event-window.ts](../src/engine/logic/event-window.ts)

<a id="engine-EventWatch"></a>

### `EventWatch`

来自 `project-ultra`

指定要记住哪种事件。一个来源可以同时满足自己的条件和未限定来源的条件。

```ts
export interface EventWatch {
  id: string;
  topic: string;
  target?: EventTargetId;
  duration?: number;
}
```

#### `id`

在同一个窗口内唯一。存档以它为键，调整列表顺序不影响已有进度。

#### `topic`

由调用方决定事件名称，不自动安装监听器。

#### `target`

可选目标。对象按身份比较，不把对象放入快照。

#### `duration`

持续秒数。省略或设为 0 时仅在下次采样出现一次。

<a id="engine-EventWindow"></a>

### `EventWindow`

来自 `project-ultra`

固定容量的事件记忆，按逻辑时间取样。适合把碰撞、物件消息或输入与持续条件组合。

每个条件只记最近一次，不缓存事件参数。两次取样间重复到达只刷新该条件。
不取样时不会过期。跨场景或读档时由调用方选择还原或清空。

```ts
export class EventWindow {
  constructor(watches: readonly EventWatch[]);
  record(topic: string, target?: EventTargetId): number;
  sample(dt: number): ReadonlyMap<string, number>;
  clear(): void;
  save(): {
      id: string;
      age: number | null;
  }[];
  restore(raw: unknown): boolean;
}
```

#### `record`

记录一次已发生的事实。未知主题或无匹配来源不分配状态。

- **返回值**　匹配的条件数。

#### `sample`

推进时间并取出本步可见的条件编号及年龄。取样后发生的事件留到下一步。

- 参数 `dt`　距上一次取样的逻辑秒数，非负。持续时间为半开区间。

#### `clear`

清除记忆，保留订阅配置。

#### `save`

输出纯数据。挂起的事件与已在第一个逻辑步读过的事件分开表示。

#### `restore`

完整验证后一次性恢复。遇到未知编号、重复记录或过期值，返回 false 并保留当前状态。

## [src/engine/logic/levels.ts](../src/engine/logic/levels.ts)

<a id="engine-crossedLevels"></a>

### `crossedLevels`

来自 `project-ultra`

返回从 from 变为 to 时穿过的全部门槛。恰好到达算开启，恰好降到阈值仍保持开启。

- 参数 `levels`　任何带数值 at 的对象，例如生命分段、计时点或 TP 费用。不会重排原表。
- **返回值**　上升时从低到高，下降时从高到低。无变化时为空。

```ts
export function crossedLevels<T extends {
    readonly at: number;
}>(from: number, to: number, levels: readonly T[]): T[];
```

## [src/engine/logic/machine.ts](../src/engine/logic/machine.ts)

<a id="engine-StateMachine"></a>

### `StateMachine`

来自 `project-ultra`

可复用层次状态机。嵌套请求按先进先出排队，局部数据与运行时间可序列化。

```ts
export class StateMachine<S extends string = string> {
  readonly id: string;
  readonly scope: GameScope;
  readonly memory: import("../index.ts").MemorySpace;
  constructor(owner: GameScope, options: StateOptions<S>);
  get state(): S;
  get elapsed(): number;
  get path(): readonly S[];
  active(state: S): StateContext<S> | undefined;
  go(to: S, payload?: unknown, reenter?: boolean): void;
  send(signal: string, payload?: unknown): void;
  step(dt: number): void;
  save(): {
      version: number;
      states: S[];
      times: number[];
      memory: import("../index.ts").MemorySave;
  };
  restore(data: unknown): boolean;
}
```

#### `memory`

当前机器独享的可存档黑板。

#### `state`

当前最深层状态。

#### `elapsed`

当前叶节点已运行的秒数。

#### `path`

整条激活链，包含所有仍在运行的祖先。

#### `active`

读取一个已激活状态的局部计时与绑定作用域。

#### `go`

转到任意节点，目标有子节点时自动进入初始分支。reenter 会重新建立目标作用域。

#### `send`

由最深的状态优先处理一个信号。没有匹配规则时向父节点查找。

#### `step`

推进指定秒数。在 after 边界拆分时间，跨多个动作也保留余量。

#### `save`

只保存有效路径、各层经过的时间和本机黑板。

#### `restore`

原子校验后重新绑定持续行为，跳过旧分支 exit 和新分支 enter，避免重复结算。

## [src/engine/logic/model.ts](../src/engine/logic/model.ts)

<a id="engine-StateContext"></a>

### `StateContext`

来自 `project-ultra`

单个激活状态的上下文。切换兄弟节点时，祖先的作用域和计时保持不变。

```ts
export interface StateContext<S extends string = string> {
  readonly machine: StateMachine<S>;
  readonly state: S;
  readonly scope: GameScope;
  readonly elapsed: number;
  readonly memory: MemorySpace;
}
```

<a id="engine-StateRule"></a>

### `StateRule`

来自 `project-ultra`

on 留空时每次 step 检查。after 按当前节点的本地秒数判断。

```ts
export interface StateRule<S extends string = string> {
  to: S;
  on?: string;
  after?: number;
  when?: (context: StateContext<S>, payload: unknown) => boolean;
  reenter?: boolean;
}
```

<a id="engine-StateNode"></a>

### `StateNode`

来自 `project-ultra`

bind 注册该状态期间的持续行为，恢复存档时也会调用。一次性效果放在 enter。

```ts
export interface StateNode<S extends string = string> {
  parent?: S;
  initial?: S;
  bind?: (context: StateContext<S>, restored: boolean) => void;
  enter?: (context: StateContext<S>, change: StateChange) => void;
  update?: (context: StateContext<S>, dt: number) => void;
  exit?: (context: StateContext<S>, change: StateChange) => void;
  rules?: readonly StateRule<S>[];
}
```

<a id="engine-StateOptions"></a>

### `StateOptions`

来自 `project-ultra`

默认由作者手动推进。填写 phases 后可跟随所选时钟。

```ts
export interface StateOptions<S extends string = string> {
  id: string;
  initial: S;
  states: Readonly<Record<S, StateNode<S>>>;
  phases?: readonly SimulationPhase[];
  snapshots?: SceneSnapshots;
  snapshotKey?: string;
}
```

<a id="engine-StateView"></a>

### `StateView`

来自 `project-ultra`

可跨对象观察的公共信息，事件目标为机器 ID。

```ts
export interface StateView {
  readonly id: string;
  readonly state: string;
  readonly elapsed: number;
  readonly scope: GameScope;
}
```

<a id="engine-StateChange"></a>

### `StateChange`

来自 `project-ultra`

可拦截的转换描述。to 可改为任意已声明的节点。

```ts
export interface StateChange {
  readonly machine: StateView;
  readonly from?: string;
  to: string;
  readonly cause: 'start' | 'restore' | 'go' | 'rule' | 'signal';
  readonly signal?: string;
  readonly payload?: unknown;
}
```

<a id="engine-StateEvents"></a>

### `StateEvents`

来自 `project-ultra`

开始与恢复只通知最终状态，正常切换可在离开旧分支前否决。

```ts
export interface StateEvents {
  'state:before': StateChange;
  'state:change': Readonly<StateChange>;
}
```

#### `'state:before'`

退出旧状态前。可修改目标或取消，原计时与监听保持不变。

#### `'state:change'`

新状态路径和行为已经生效。

## [src/engine/logic/playlist.ts](../src/engine/logic/playlist.ts)

<a id="engine-playlistOrders"></a>

### `playlistOrders`

来自 `project-ultra`

loop 顺序播放，pingPong 来回换向且不重复端点，shuffle 每轮无放回，random 每次独立抽取。

```ts
export const playlistOrders: readonly [
    "loop",
    "pingPong",
    "shuffle",
    "random"
];
```

<a id="engine-PlaylistOrder"></a>

### `PlaylistOrder`

来自 `project-ultra`

可序列化的选取顺序，供通用序列和编辑器共用。

```ts
export type PlaylistOrder = (typeof playlistOrders)[number];
```

<a id="engine-Playlist"></a>

### `Playlist`

来自 `project-ultra`

按编号还原指定一步，不需要重放先前所有步骤，也不会推进战斗或事件总线的随机数流。

数组在构造时浅拷贝。同一内容的多个条目仍是不同位置，可用于增加其比重。
调用者可用已执行次数、房间访问次数或节拍作下标。保存状态只需要保留该下标与原配置。

```ts
export class Playlist<T> {
  readonly entries: readonly T[];
  readonly order: PlaylistOrder;
  readonly seed: number;
  constructor(entries: readonly T[], order?: PlaylistOrder, seed?: number);
  indexAt(step: number): number;
  at(step: number): T;
}
```

#### `constructor`

至少一项。seed 是 0 到 2³²−1 之间的整数。

#### `indexAt`

返回本步使用的原始下标，方便记录、解释或高亮界面中的对应条目。

#### `at`

无需消耗或前进。多次读取同一步得到同一项。

## [src/engine/logic/triggers.ts](../src/engine/logic/triggers.ts)

<a id="engine-TriggerRule"></a>

### `TriggerRule`

来自 `project-ultra`

test 只读，run 可以操作宿主。未给 run 时，仍可从总线监听此条件。

```ts
export interface TriggerRule<T> extends TriggerTiming {
  id: string;
  test: (context: Readonly<T>, state: Readonly<TriggerState>) => boolean;
  run?: (edge: TriggerEdge, context: T) => void;
}
```

<a id="engine-TriggerOptions"></a>

### `TriggerOptions`

来自 `project-ultra`

触发器组及其执行顺序。指定 snapshots 后，组内所有规则共享一份计时快照。

```ts
export interface TriggerOptions<T> {
  id: string;
  rules: readonly TriggerRule<T>[];
  snapshots?: SceneSnapshots;
  snapshotKey?: string;
}
```

<a id="engine-TriggerEvents"></a>

### `TriggerEvents`

来自 `project-ultra`

规则跨越时间门限时发出的前后通知。target 是规则编号，data.group 标明组。

```ts
export interface TriggerEvents {
  'trigger:before': TriggerEdge;
  'trigger:after': TriggerEdge;
}
```

#### `'trigger:before'`

拦截一次进入、周期或离开。取消时保留计时和边沿，不会在下一帧重新进入。

#### `'trigger:after'`

本次回调已正常完成。可按触发器 id 监听，group 标记所属规则组。

<a id="engine-TriggerSet"></a>

### `TriggerSet`

来自 `project-ultra`

独立时域的触发器组。可由房间、AI、战斗菜单或插件时钟驱动。

所有条件看到上次提交的状态。动作产生的变化在下一次 step 采样。一个回调报错不妨碍其它规则。

```ts
export class TriggerSet<T> {
  readonly id: string;
  readonly scope: GameScope;
  constructor(owner: GameScope, options: TriggerOptions<T>);
  state(id: string): Readonly<TriggerState> | undefined;
  step(context: T, dt: number): readonly TriggerEdge[];
  save(): {
      version: number;
      states: {
          active: boolean;
          pending: number;
          age: number;
          visits: number;
          id: string;
      }[];
  };
  restore(raw: unknown): boolean;
}
```

#### `state`

返回独立读数，不会触发采样。

#### `step`

传入本次逻辑步的输入和秒数，返回全部跨越的边沿，包括被监听器取消的边沿。

#### `save`

不保存闭包、对象引用或下一次尚未读取的输入。

#### `restore`

按稳定 ID 匹配，允许调整顺序。残缺、重复和越界数据一律不改变当前状态。

## [src/engine/logic/utility.ts](../src/engine/logic/utility.ts)

<a id="engine-UtilityAction"></a>

### `UtilityAction`

来自 `project-ultra`

得分越高越优先。返回 false 立刻排除，即使最短持续时间尚未结束。

```ts
export interface UtilityAction<T> {
  score: number | ((input: Readonly<T>, view: DecisionView) => number | false);
  hold?: number;
  cooldown?: number;
}
```

#### `hold`

执行后至少保持多久。单位由 decide() 的 dt 决定。

#### `cooldown`

离开后多久才能再次选中。

<a id="engine-UtilityScore"></a>

### `UtilityScore`

来自 `project-ultra`

每个候选的本次估值，可用于定位行为抖动与无可用行为。

```ts
export type UtilityScore = Readonly<{
    id: string;
    score?: number;
    status: 'available' | 'excluded' | 'cooldown' | 'fault';
}>;
```

<a id="engine-DecisionView"></a>

### `DecisionView`

来自 `project-ultra`

评分时读取的是上次已完成的选择与当前已用时。

```ts
export interface DecisionView {
  readonly id: string;
  readonly current?: string;
  readonly elapsed: number;
}
```

<a id="engine-Decision"></a>

### `Decision`

来自 `project-ultra`

切换目标前的请求。next 只能改成可用动作或 undefined。

```ts
export interface Decision {
  readonly agent: DecisionView;
  readonly previous?: string;
  next?: string;
  readonly scores: readonly UtilityScore[];
}
```

<a id="engine-UtilityEvents"></a>

### `UtilityEvents`

来自 `project-ultra`

仅在决策尝试改变时派发，目标是决策器 ID。

```ts
export interface UtilityEvents {
  'ai:before': Decision;
  'ai:change': Readonly<Decision>;
}
```

#### `'ai:before'`

改变提议或阻止行动切换。取消会保留原动作。

#### `'ai:change'`

已提交本次选择，旧动作进入冷却。

<a id="engine-UtilityOptions"></a>

### `UtilityOptions`

来自 `project-ultra`

独立决策器配置。margin 是切换必须超过的分差，用于抵抗边界来回跳动。

```ts
export interface UtilityOptions<T, A extends string = string> {
  id: string;
  actions: Readonly<Record<A, UtilityAction<T>>>;
  margin?: number;
  snapshots?: SceneSnapshots;
  snapshotKey?: string;
}
```

<a id="engine-ScoreInput"></a>

### `ScoreInput`

来自 `project-ultra`

评分补丁的输入，仅对有效候选计算。

```ts
export interface ScoreInput<T> {
  input: Readonly<T>;
  id: string;
  agent: DecisionView;
}
```

<a id="engine-UtilityAI"></a>

### `UtilityAI`

来自 `project-ultra`

确定性效用 AI。相同候选表可由多个独立实例共享，不共用计时和冷却。

```ts
export class UtilityAI<T, A extends string = string> implements DecisionView {
  readonly id: string;
  readonly scope: GameScope;
  readonly scoring: Pipeline<number, ScoreInput<T>>;
  constructor(owner: GameScope, options: UtilityOptions<T, A>);
  get current(): A | undefined;
  get elapsed(): number;
  get scores(): readonly Readonly<{
      id: string;
      score?: number;
      status: "available" | "excluded" | "cooldown" | "fault";
  }>[];
  cooldown(id: A): number;
  decide(input: Readonly<T>, dt?: number): A | undefined;
  save(): {
      version: number;
      current: A | null;
      elapsed: number;
      cooldowns: {
          id: A;
          remaining: number;
      }[];
  };
  restore(data: unknown): boolean;
}
```

#### `current`

上次提交的动作。没有可用项时可为空。

#### `elapsed`

当前选择持续的时间。

#### `scores`

最近一次决策的全部评分，保持声明顺序。

#### `cooldown`

距离可以再次选择该动作还需多久。

#### `decide`

推进冷却、计算得分并返回动作 ID。调用者提供 dt，可按秒、回合或节拍计算。

#### `save`

持久化上一次选择、经过时间与剩余冷却。

#### `restore`

原子校验后恢复。不会触发选择改变事件或调用评分函数。

## [src/engine/motion/model.ts](../src/engine/motion/model.ts)

<a id="engine-Pose"></a>

### `Pose`

来自 `project-ultra`

同一轨道的每个姿势必须含相同通道。

```ts
export type Pose<K extends string = string> = Readonly<Record<K, number>>;
```

<a id="engine-PoseOptions"></a>

### `PoseOptions`

来自 `project-ultra`

可手动更新，或绑定一个或多个场景时钟。角度通道按弧度走最短路径。

```ts
export interface PoseOptions<K extends string = string> {
  id: string;
  clips: Readonly<Record<string, Clip<Pose<K>>>>;
  initial: string;
  angles?: readonly K[];
  phases?: readonly SimulationPhase[];
  snapshots?: SceneSnapshots;
  snapshotKey?: string;
}
```

<a id="engine-PoseView"></a>

### `PoseView`

来自 `project-ultra`

跨动画轨道的事件视图。

```ts
export interface PoseView {
  readonly id: string;
  readonly name: string;
  readonly scope: GameScope;
  readonly pose: Pose;
  readonly frame: number;
  readonly done: boolean;
}
```

<a id="engine-Blend"></a>

### `Blend`

来自 `project-ultra`

过渡按当前播放倍率计算。重复设置相同片段时默认继续播放。

```ts
export interface Blend {
  duration?: number;
  ease?: Keyframe[2];
  restart?: boolean;
}
```

<a id="engine-PlayRequest"></a>

### `PlayRequest`

来自 `project-ultra`

一次片段切换的请求。

```ts
export interface PlayRequest extends Blend {
  readonly track: PoseView;
  readonly from: string;
  to: string;
}
```

<a id="engine-AnimationEvents"></a>

### `AnimationEvents`

来自 `project-ultra`

以动画轨道 ID 作为目标。仅逻辑更新发出帧标记。

```ts
export interface AnimationEvents {
  'animation:before': PlayRequest;
  'animation:play': {
      track: PoseView;
      from: string;
      to: string;
  };
  'animation:cue': Marker & {
      track: PoseView;
  };
  'animation:end': {
      track: PoseView;
      clip: string;
  };
}
```

#### `'animation:before'`

显式切换片段前可修改目标、过渡时间或取消。

#### `'animation:play'`

显式切换或自动衔接到下一段动画。

#### `'animation:cue'`

到达关键帧。at 为在这次 step 中经过的实际秒数。

#### `'animation:end'`

播放完最后一帧并停住。

## [src/engine/motion/track.ts](../src/engine/motion/track.ts)

<a id="engine-PoseTrack"></a>

### `PoseTrack`

来自 `project-ultra`

可在动画中途打断并从当前混合姿势续接。临时偏移放在 effects 中，不累积到下一帧。

```ts
export class PoseTrack<K extends string = string> implements PoseView {
  readonly id: string;
  readonly scope: GameScope;
  readonly effects: Pipeline<Pose<K>, PoseTrack<K>>;
  constructor(owner: GameScope, options: PoseOptions<K>);
  get name(): string;
  get frame(): number;
  get done(): boolean;
  get blending(): boolean;
  get speed(): number;
  set speed(value: number);
  get pose(): Pose<K>;
  play(name: string, blend?: Blend): boolean;
  queue(name: string): void;
  step(dt: number): void;
  save(): {
      version: number;
      cursor: {
          name: string;
          step: number;
          elapsed: number;
          cycles: number;
          done: boolean;
          entering: boolean;
          queued?: string;
      };
      speed: number;
      fade: {
          start: Readonly<Record<K, number>>;
          elapsed: number;
          duration: number;
          ease: NonNullable<Keyframe[2]>;
      } | null;
  };
  restore(data: unknown): boolean;
}
```

#### `speed`

播放倍率，0 可暂停。

#### `pose`

即时读取姿势。包含当前仍生效的临时修正，不触发标记。

#### `play`

切换片段，可设置持续时间、缓动与是否从头播放。

#### `queue`

在当前循环结束后切到新片段。

#### `step`

按关键帧边界推进。标记回调可立刻打断当前动作，余下时间进入新动作。

#### `save`

保存当前帧、播放倍率和未完成的姿势过渡。

#### `restore`

还原时不重放已经经过的关键帧。

## [src/engine/panel-stack.ts](../src/engine/panel-stack.ts)

签名中使用的本地类型

```ts
type Build = (page: CustomPage, game: Game) => Panel;
```

<a id="engine-CustomPage"></a>

### `CustomPage`

来自 `project-ultra`

应用自建页面，与背包和商店共用 game.panels 及 panel:* 事件。

```ts
export type CustomPage = `user:${string}`;
```

<a id="engine-PanelView"></a>

### `PanelView`

来自 `project-ultra`

只读绘制模型。index 对空列表为 -1，读取不会提交选择或发送焦点事件。

```ts
export interface PanelView extends Panel {
  page: CustomPage;
  index: number;
  notice?: Text;
}
```

<a id="engine-PanelResult"></a>

### `PanelResult`

来自 `project-ultra`

accepted 表示回调已正常返回。延后写入等结果应另听对应业务事件。

```ts
export type PanelResult = 'accepted' | 'disabled' | 'cancelled' | 'stale' | 'failed' | 'busy';
```

<a id="engine-PanelStack"></a>

### `PanelStack`

来自 `project-ultra`

以行键保持焦点和父页位置。读取时重新计算列表，确认前再次按键查找。

```ts
export class PanelStack {
  constructor(game: Game, build: Build, owner?: GameScope);
  get page(): `user:${string}` | undefined;
  get depth(): number;
  view(): PanelView | undefined;
  open(page: CustomPage, key?: string): void;
  back(): void;
  close(): void;
  notice(text: Text): void;
  move(delta: number): void;
  seek(index: number): void;
  choose(key?: string | undefined, step?: -1 | 1): PanelResult;
}
```

#### `constructor`

- 参数 `owner`　活动或对象的作用域。销毁时关闭面板，离开后借出的导航对象失效。

#### `page`

当前页或 undefined。

#### `depth`

按返回次序保留的层数，含当前页面。

#### `view`

返回本次绘制的只读数据，键被移除时只回落到相邻位置，不执行替代项。

#### `open`

推入页面，首次进入可用稳定键选中指定行。

#### `back`

恢复父页的焦点。根页返回时关闭整个栈。

#### `close`

清理所有页面。作用域失效时不会再次开放导航。

#### `notice`

在当前页留下提示。切换焦点会清空。

#### `move`

按当前排列循环移动。传 0 只同步列表变化。

#### `seek`

直接到达目标行，负数从末尾倒数。越界夹到首尾，不逐个触发路过的焦点。

#### `choose`

确认指定行或当前行。指定步长时只调节可调行，确认事件后按稳定键再次检查。

## [src/engine/panels.ts](../src/engine/panels.ts)

<a id="engine-PanelPage"></a>

### `PanelPage`

来自 `project-ultra`

项目与插件的页面使用 user: 前缀，可任意嵌套。

```ts
export type PanelPage = 'shop' | 'bag' | 'gear' | 'target' | 'buy' | 'sell' | 'recruits' | 'slot' | `user:${string}`;
```

<a id="engine-PanelContext"></a>

### `PanelContext`

来自 `project-ultra`

一次求值的页面状态。item 在目标页表示道具，槽位页表示装备。

```ts
export interface PanelContext {
  readonly game: Game;
  readonly page: PanelPage;
  readonly hero: number;
  readonly item: number;
}
```

<a id="engine-PanelControls"></a>

### `PanelControls`

来自 `project-ultra`

仅在选择回调中生效的页面导航。回到上层时按稳定键找回原位置。

```ts
export interface PanelControls extends PanelContext {
  readonly step?: -1 | 1;
  open: (page: `user:${string}`, key?: string) => void;
  close: () => void;
  back: () => void;
  notice: (text: Text) => void;
}
```

#### `step`

调节命令收到 -1 或 1。普通确认不带此字段。

#### `open`

可在首次打开时按键定位，避免短暂聚焦错误的行。

<a id="engine-PanelEntry"></a>

### `PanelEntry`

来自 `project-ultra`

一条菜单操作。muted 仅改变颜色，disabled 同时阻止按键与点击提交。

```ts
export interface PanelEntry {
  readonly key: string;
  readonly label: Text;
  readonly quantity?: number;
  readonly member?: number;
  readonly adjustable?: boolean;
  readonly meta?: Text;
  readonly hint?: Text;
  readonly muted?: boolean;
  readonly disabled?: boolean;
  readonly accept: (navigation: PanelControls) => void;
}
```

#### `quantity`

物品数量。独立保留排版宽度，长标题不会把件数挤掉。

#### `member`

关联队伍的稳定下标。重排或翻页时，左侧队员卡跟随此人。

#### `adjustable`

允许支持调节的宿主向该行发送增减步长。默认行只处理确认。

<a id="engine-Panel"></a>

### `Panel`

来自 `project-ultra`

页面标题与稳定键列表。无操作时仍可用返回键退出。

```ts
export interface Panel {
  readonly title: Text;
  readonly items: readonly PanelEntry[];
}
```

<a id="engine-PanelSelection"></a>

### `PanelSelection`

来自 `project-ultra`

当前聚焦或确认的操作。key 是事件目标，下标从零开始。

```ts
export interface PanelSelection extends PanelContext {
  readonly step?: -1 | 1;
  readonly index: number;
  readonly entry: PanelEntry;
}
```

#### `step`

请求或提交时的调节方向。焦点与普通确认均不带方向。

<a id="engine-PanelTab"></a>

### `PanelTab`

来自 `project-ultra`

切换地图菜单页签前的请求。page 和 hero 是出发点，可修改 to 与 member。

```ts
export interface PanelTab extends PanelContext {
  to: 'bag' | 'gear' | 'recruits';
  member: number;
}
```

<a id="engine-StorageSelection"></a>

### `StorageSelection`

来自 `project-ultra`

寄存界面当前选中项。item 为物品目录下标，side 指出本次从哪一栏取出。

```ts
export interface StorageSelection {
  readonly game: Game;
  readonly id: string;
  readonly side: 'pocket' | 'storage' | 'pending';
  readonly item: number;
  readonly count: number;
}
```

<a id="engine-StoreSelection"></a>

### `StoreSelection`

来自 `project-ultra`

店主界面的选中项。page 和 key 描述稳定路径，stock 保留原始货架下标。

```ts
export interface StoreSelection {
  readonly game: Game;
  readonly id: string;
  readonly page: string;
  readonly key: string;
  readonly stock?: number;
}
```

<a id="engine-PanelEvents"></a>

### `PanelEvents`

来自 `project-ultra`

open / close 以页面为目标。before 可取消。after 表示回调执行完成，具体资源是否支付见 campaign:after。

```ts
export interface PanelEvents {
  'store:focus': StoreSelection;
  'store:before': StoreSelection & {
      readonly stage: 'choose' | 'ask' | 'commit';
  };
  'store:result': StoreSelection & {
      readonly stage: 'choose' | 'ask' | 'commit';
      readonly success: boolean;
  };
  'store:line': StoreSelection & {
      readonly index: number;
      text: Text;
      voice: number;
      speed: number;
  };
  'store:heard': StoreSelection;
  'storage:focus': StorageSelection;
  'storage:before': StorageSelection & {
      amount: number;
  };
  'storage:result': StorageSelection & {
      amount: number;
      success: boolean;
  };
  'panel:tab': PanelTab;
  'panel:open': PanelContext;
  'panel:close': PanelContext;
  'panel:focus': PanelSelection;
  'panel:before': PanelSelection;
  'panel:after': PanelSelection;
}
```

#### `'store:focus'`

店主选单的焦点变化。target 为行键。

#### `'store:before'`

点选、打开确认框或正式执行之前。可取消，执行时复查行键与成交条件。

#### `'store:result'`

菜单动作完成或被拒绝。stage 为 ask 时只代表确认框是否打开。

#### `'store:line'`

显示店主的下一句台词前，允许改写文本、速度和声线。

#### `'store:heard'`

最后一句话读完。中途退出不触发。

#### `'storage:focus'`

光标换到新的物品或来源栏。target 为物品下标的十进制文本。

#### `'storage:before'`

玩家要求存取或补领，允许取消或更改件数。最终交易仍经 campaign:before。

#### `'storage:result'`

一次界面操作已结束，success 表示交易已入账。

#### `'panel:tab'`

装备、背包和招募页签切换前。可取消或重定向到另一队员。

#### `'panel:open'`

探索面板或子页已打开。

#### `'panel:close'`

离开当前面板，可能即将进入其他页面。

#### `'panel:focus'`

探索菜单光标选中一行。

#### `'panel:before'`

选项执行前。可拦截本次按键，修改列表后按键名复查。

#### `'panel:after'`

所选面板动作已经执行。

## [src/engine/particles.ts](../src/engine/particles.ts)

<a id="engine-ParticleSeed"></a>

### `ParticleSeed`

来自 `project-ultra`

位置、初始速度和恒定加速度均为逻辑像素制。data 可以是任意临时对象，不写入存档。

```ts
export interface ParticleSeed<T = unknown> extends Point {
  lifetime: number;
  kind?: string;
  dx?: number;
  dy?: number;
  ax?: number;
  ay?: number;
  angle?: number;
  spin?: number;
  size?: number;
  color?: string;
  alpha?: number;
  data?: T;
}
```

<a id="engine-Particle"></a>

### `Particle`

来自 `project-ultra`

粒子实例，id 单调增长。回调可置 alive 为 false 以提前销毁。

```ts
export interface Particle<T = unknown> extends Required<Omit<ParticleSeed<T>, 'data'>> {
  readonly id: number;
  readonly group: string;
  age: number;
  alive: boolean;
  data?: T;
}
```

<a id="engine-ParticleOptions"></a>

### `ParticleOptions`

来自 `project-ultra`

粒子作用域内的可选逻辑。active 按场景选择暂停，update 在本步积分前运行。

```ts
export interface ParticleOptions<T = unknown> {
  name?: string;
  capacity?: number;
  seed?: number;
  active?: (phase: SimulationPhase) => boolean;
  update?: (particle: Particle<T>, dt: number, system: Particles<T>) => void;
}
```

<a id="engine-ParticleEvents"></a>

### `ParticleEvents`

来自 `project-ultra`

before 可取消，tick 在有直接监听时才采样。整场卸载不会逐个发送结束事件。

```ts
export interface ParticleEvents {
  'particle:before': {
      group: string;
      seed: ParticleSeed;
  };
  'particle:born': {
      particle: Particle;
  };
  'particle:tick': {
      particle: Particle;
      dt: number;
  };
  'particle:end': {
      particle: Particle;
      reason: 'expired' | 'removed' | 'fault';
  };
}
```

#### `'particle:before'`

生成粒子之前。可改种子参数或取消发射。

#### `'particle:born'`

粒子已进入对象池。

#### `'particle:tick'`

当前粒子执行自定义更新和运动之前。

#### `'particle:end'`

粒子寿命结束、被移除或发生异常。

<a id="engine-Particles"></a>

### `Particles`

来自 `project-ultra`

绑定地图、战斗或插件寿命的粒子场。子粒子从下一步开始模拟，超出预算时丢弃新粒子。

```ts
export class Particles<T = unknown> {
  readonly name: string;
  readonly scope: GameScope;
  readonly capacity: number;
  readonly dice: Dice;
  dropped: number;
  constructor(scope: GameScope, options?: ParticleOptions<T>);
  get items(): readonly Particle<T>[];
  emit(seed: ParticleSeed<T>): Particle<T> | undefined;
  burst(count: number, make: (index: number, dice: Dice) => ParticleSeed<T>): number;
  drain(): void;
  dispose(): void;
}
```

#### `items`

按创建顺序稳定遍历。列表在模拟期间原地压缩，请勿储存数组下标。

#### `emit`

被拦截、预算已满或粒子场停止时返回 undefined。

#### `burst`

按数量发射，使用该系统独享的随机源。返回实际生成数。

#### `drain`

停止接收新粒子，等已有粒子播放完毕后自动释放。

#### `dispose`

立即停止并释放与场景的关联。

## [src/engine/pattern.ts](../src/engine/pattern.ts)

<a id="engine-Emission"></a>

### `Emission`

来自 `project-ultra`

相对波次起点的事件。repeat 计入首次，interval 单位为秒。

```ts
export type Emission = {
    at: number;
    interval?: number;
    repeat?: number;
    fire: (arena: Arena, index: number) => void;
};
```

<a id="engine-sequence"></a>

### `sequence`

来自 `project-ultra`

编译可在多轮复用的时序谱，相同时间点按声明顺序发射。

```ts
export function sequence(...events: Emission[]): Pattern;
```

<a id="engine-ring"></a>

### `ring`

来自 `project-ultra`

均匀发射圆环，可在任一相位留出缺口。角度单位为弧度。

```ts
export function ring(a: Arena, x: number, y: number, speed: number, count: number, angle: number, gap?: number): void;
```

<a id="engine-Spread"></a>

### `Spread`

来自 `project-ultra`

固定或瞄准目标点的扇形发射。宽度包含两端，单位为弧度。

```ts
export type Spread = Pick<Shot, 'x' | 'y'> & {
    aim: number | Point;
    count: number;
    speed: number;
    arc: number;
    gaps?: readonly number[];
    shot?: Omit<Shot, 'x' | 'y' | 'dx' | 'dy'>;
};
```

<a id="engine-spread"></a>

### `spread`

来自 `project-ultra`

射击时只采样一次目标，后续转弯可交给 shot.turn 或 shot.tick。

```ts
export function spread(a: Arena, s: Spread): Bullet[];
```

<a id="engine-Beam"></a>

### `Beam`

来自 `project-ultra`

预警射线。from 和 to 为两端圆心，width 为直径，active 以秒计且不包含预警。

```ts
export interface Beam {
  from: Point;
  to: Point;
  width: number;
  warning: number;
  active: number;
  shot?: Omit<Shot, 'x' | 'y' | 'dx' | 'dy' | 'shape' | 'angle' | 'radius' | 'lifetime' | 'warning' | 'persistent'> & Partial<Pick<Shot, 'dx' | 'dy'>>;
}
```

#### `shot`

可指定速度、旋转、伤害规则、发射者以及脚本。

<a id="engine-beam"></a>

### `beam`

来自 `project-ultra`

预警、绘制与命中使用同一条胶囊，不另建装饰弹。

```ts
export function beam(a: Arena, { from, to, width, warning, active, shot }: Beam): Bullet;
```

<a id="engine-Pickup"></a>

### `Pickup`

来自 `project-ultra`

可以在爆炸、净化和格挡后留下的拾取物。指定范围后才会向灵魂靠拢。

```ts
export type Pickup = {
    kind?: string;
    radius?: number;
    lifetime?: number;
    attract?: number;
    speed?: number;
} & ({
    tp: number;
} | {
    heal: number;
    target?: number | 'all';
});
```

<a id="engine-drop"></a>

### `drop`

来自 `project-ultra`

在事件坐标生成拾取物。默认延续当前发射者，接触才会计入战报。

```ts
export function drop(a: Arena, position: Point, pickup: Pickup): Bullet;
```

## [src/engine/physics/companions.ts](../src/engine/physics/companions.ts)

<a id="engine-CompanionOptions"></a>

### `CompanionOptions`

来自 `project-ultra`

delay 为队员之间的跳跃延迟秒数，spacing 为期望站距，speed 为横向跟进速度。

```ts
export interface CompanionOptions {
  delay?: number;
  spacing?: number;
  speed?: number;
  snapshot?: string | false;
}
```

<a id="engine-PlatformParty"></a>

### `PlatformParty`

来自 `project-ultra`

可选的同伴跟随器。沿重力方向按秒重放，而非停在空中的最后一段脚印。

```ts
export class PlatformParty {
  readonly scope: GameScope;
  readonly motor: PlatformMotion;
  constructor(motor: PlatformMotion, options?: CompanionOptions);
  dispose(): void;
}
```

#### `dispose`

主动恢复普通行走队列。释放 PlatformMotion 时自动调用同一清理逻辑。

## [src/engine/physics/gravity.ts](../src/engine/physics/gravity.ts)

签名中使用的本地类型

```ts
type Surface = Platform & {
    previous: Point;
    active: boolean;
};
```

<a id="engine-GravityOptions"></a>

### `GravityOptions`

来自 `project-ultra`

弹幕与地图共享的物理参数，坐标为逻辑像素。

```ts
export type GravityOptions = Pick<ArenaOptions, 'box' | 'platforms' | 'pull' | 'jumpWindow' | 'gravity' | 'jumpSpeed' | 'shortHop'>;
```

<a id="engine-GravityContact"></a>

### `GravityContact`

来自 `project-ultra`

将单向平台与宿主的实体地形合并。side 是沿平台方向的坐标，lo 和 hi 是沿重力轴的合法中心范围。

```ts
export interface GravityContact {
  followBoundary?: boolean;
  reach?: number;
  limits?: (next: Readonly<Point>) => {
      side: number;
      lo: number;
      hi: number;
  };
  jump?: (speed: number) => number | false;
}
```

#### `followBoundary`

本步从实体边界起跑时沿斜面行走。独立移动平台仍由轨迹接管。

<a id="engine-Gravity"></a>

### `Gravity`

来自 `project-ultra`

单向平台和四向跳跃的连续判定。坐标相对于提供的运动区域。

```ts
export class Gravity {
  jumps: number;
  constructor(options: ArenaOptions | GravityOptions);
  get surfaces(): readonly Readonly<Surface>[];
  get pull(): Pull;
  get support(): string | undefined;
  get grounded(): boolean;
  get horizontal(): boolean;
  save(): {
      pull: Pull;
      velocity: number;
      queue: number;
      edge: number;
      held: boolean;
      rising: boolean;
      grounded: boolean;
      support: string | null;
      jumps: number;
  };
  restore(data: unknown, time: number, box: Box): boolean;
  release(): void;
  redirect(pull: Pull, impulse: number): void;
  input(held: ReadonlySet<string>, active: boolean): void;
  command(held: boolean, pressed: boolean): void;
  get speedAlongPull(): number;
  move(p: Point, previousSide: number, box: Box, r: number, dt: number, time: number, drop: boolean, contact?: GravityContact): void;
}
```

#### `surfaces`

平台中心和本帧可见性，供渲染和调试共用。

#### `support`

当前落脚的平台 ID。边界或空中为 undefined。

#### `grounded`

上一物理步结束时是否踩在落脚边界或平台上。

#### `save`

只记录物理状态和支撑物 ID。轨迹函数、角色位置、时钟与场地由宿主保管。

#### `restore`

按保存时刻重新采样平台。无效数据或缺失的支撑面不会更改现有状态。

#### `release`

离开重力形态时丢弃上一次轨迹，重新出现时不会扫过整幅画面。

#### `redirect`

切换受力方向时，中断旧的起跳与落脚关系。

#### `input`

输入可以在不足一个物理步时到达，按下沿保留到下一物理步。

#### `command`

外部控制器可独立提供持续与新按下的跳跃键，支持短按、触控与回放。

#### `speedAlongPull`

当前沿重力正向的速度。起跳时为负数。

#### `move`

横移由宿主提供。先继承平台位移，再按相对运动找最早的落点。

## [src/engine/physics/platform.ts](../src/engine/physics/platform.ts)

<a id="engine-PlatformOptions"></a>

### `PlatformOptions`

来自 `project-ultra`

坐标和高度为像素，速度与加速度以秒计。默认按重力反方向或 jump 起跳，按重力方向下穿。

```ts
export interface PlatformOptions extends Omit<GravityOptions, 'box'> {
  id?: string;
  snapshot?: string | false;
  height?: number;
  speed?: number;
  runSpeed?: number;
  acceleration?: number;
  brake?: number;
}
```

#### `snapshot`

默认随房间保存。可指定跨版本稳定的组件名，false 禁止保存此控制器。

<a id="engine-PlatformControl"></a>

### `PlatformControl`

来自 `project-ultra`

tangent 为沿地面的目标速度。jump 是按下沿，held 决定是否保持长跳。

```ts
export interface PlatformControl {
  tangent: number;
  jump: boolean;
  held: boolean;
  drop: boolean;
}
```

<a id="engine-PlatformJump"></a>

### `PlatformJump`

来自 `project-ultra`

起跳前可改变正向的力度或取消本次跳跃。

```ts
export interface PlatformJump {
  controller: PlatformMotion;
  speed: number;
}
```

<a id="engine-PlatformContact"></a>

### `PlatformContact`

来自 `project-ultra`

脚底接触的边沿。surface 省略代表实体地形或房间边界。

```ts
export interface PlatformContact {
  controller: PlatformMotion;
  kind: 'land' | 'leave';
  surface?: string;
}
```

<a id="engine-PlatformMotion"></a>

### `PlatformMotion`

来自 `project-ultra`

可在事件内动态安装，释放或离开房间时自动恢复原先的行走逻辑。

```ts
export class PlatformMotion {
  readonly world: World;
  readonly scope: GameScope;
  readonly id: string;
  readonly controls: Pipeline<PlatformControl, Drive>;
  readonly gravity: Gravity;
  constructor(world: World, options?: PlatformOptions, owner?: Lifetime);
  get time(): number;
  get height(): number;
  get tangent(): number;
  get grounded(): boolean;
  get support(): string | undefined;
  redirect(pull: Pull, impulse?: number): void;
  dispose(): void;
}
```

#### `time`

地图移动模拟秒。暂停、对话和离开地图后的战斗不推进这个时钟。

#### `height`

角色沿重力轴的身体高度。

#### `redirect`

改变重力或施加弹射。impulse 为沿新重力方向的有符号速度。

#### `dispose`

立即交还输入。重复释放无效。

## [src/engine/plugins.ts](../src/engine/plugins.ts)

<a id="engine-pluginAPI"></a>

### `pluginAPI`

来自 `project-ultra`

宿主插件协议版本。与项目内容版本、存档迁移版本分开。

```ts
export const pluginAPI = 1;
```

<a id="engine-Plugin"></a>

### `Plugin`

来自 `project-ultra`

安装函数可返回清理函数。requires 声明必需插件的 id，顺序由宿主解析。

```ts
export interface Plugin {
  readonly id: string;
  readonly api: typeof pluginAPI;
  readonly version?: string;
  readonly requires?: readonly string[];
  setup: (api: PluginContext) => void | Cancel;
}
```

<a id="engine-PluginContext"></a>

### `PluginContext`

来自 `project-ultra`

在一个游戏实例内注册可撤销的事件、定时器和共享服务。

```ts
export class PluginContext extends EventScope<GameEvents> {
  readonly game: Game;
  constructor(game: Game, id: string);
  readonly memory: MemorySpace;
  translations(pack: Catalog, priority?: number): Cancel;
  forRooms(install: (visit: RoomVisit, scope: GameScope) => void | Cancel, priority?: number): Cancel;
  forObjects(install: (life: ObjectLife) => void | Cancel, options?: QueryTriggers<GameEvents>): Cancel;
  forBattles(install: (battle: Encounter, scope: GameScope) => void | Cancel): Cancel;
  forEnemies(install: (life: EnemyLife) => void | Cancel): Cancel;
  forMoves(install: (life: MoveLife) => void | Cancel): Cancel;
  forArenas(install: (arena: Arena, scope: GameScope) => void | Cancel): Cancel;
  forWaves(install: (wave: BattleEvents['wave:start']) => void | Cancel): Cancel;
  provide<T>(name: string, service: T): Cancel;
  use<T>(name: string): T;
}
```

#### `memory`

可长期保留的插件数据视图。剧情战斗中每次操作都访问当前草稿，独立试战请使用 battle.memory。

#### `translations`

挂载插件自己的词典，卸载或安装回滚时撤销。

#### `forRooms`

立即接管当前和后续房间。首次激活前安装的插件只收到一次 start。

#### `forObjects`

给当前和后续房间的每个有效对象安装行为。隐藏、替换、撤下、离场和卸载都会释放旧行为。

- 参数 `install`　收到带作用域的对象。延迟操作请在执行时读取 life.npc 的最新坐标。
- 参数 `options`　可额外指定刷新事件和优先级。默认早于普通房间入场脚本执行。

#### `forBattles`

在已有与未来的战斗中各安装一次。战斗结束、主动撤销或卸载插件都会清理资源。

#### `forEnemies`

按敌人实例安装。回调中的 scope 同时属于本插件和这名敌人。

#### `forMoves`

每名实际出手者每轮安装一次，包括插件加载时已经在场的招式。

同一招拆出的多个意图放在 intents 中。安装的行为在下一次编队、角色退场、战斗结束或插件卸载时撤下。

#### `forArenas`

同时接管普通训练、剧情或手动构造的战场。离线录制与回放有独立实例。

#### `forWaves`

接管战斗中的弹幕，包括加载时已经开始的波次。

#### `provide`

以唯一名称提供能力。随插件卸载自动撤销。

#### `use`

获得依赖提供的服务。缺失时抛出带服务名的异常。

<a id="engine-PluginHost"></a>

### `PluginHost`

来自 `project-ultra`

按依赖顺序加载，按逆序卸载。有错误的插件和它的依赖方会被隔离。

```ts
export class PluginHost {
  constructor(game: Game);
  get ids(): string[];
  has(id: string): boolean;
  service<T>(name: string): T | undefined;
  install(...plugins: Plugin[]): string[];
  dependents(id: string): string[];
  uninstall(id: string, cascade?: boolean): boolean;
  dispose(): void;
}
```

#### `install`

同一批次可以乱序提交。返回本次成功安装的 id，重复、缺失依赖或循环引用写入诊断。

#### `dependents`

查询直接依赖当前插件的已安装插件。

#### `uninstall`

存在依赖方时默认拒绝卸载。cascade=true 会先移除依赖方。

#### `dispose`

逆序卸载，仅清理这个游戏实例。

## [src/engine/portable.ts](../src/engine/portable.ts)

<a id="engine-saveFileLimit"></a>

### `saveFileLimit`

来自 `project-ultra`

单份交换文件最大 UTF-8 字节数。读文件前可以先检查 File.size。

```ts
export const saveFileLimit: number;
```

<a id="engine-SaveFileInfo"></a>

### `SaveFileInfo`

来自 `project-ultra`

仅供确认界面使用。旧修订的场景 ID 可能还没有迁移。

```ts
export interface SaveFileInfo {
  readonly room: string;
  readonly hp: readonly number[];
  readonly gold: number;
  readonly revision: number;
}
```

<a id="engine-SaveFilePreview"></a>

### `SaveFilePreview`

来自 `project-ultra`

读取成功只代表可展示摘要。load 会重新执行正常的迁移与全量校验。

```ts
export type SaveFilePreview = {
    state: 'invalid' | 'project' | 'version' | 'size' | 'stale';
} | {
    state: 'ready';
    info: SaveFileInfo;
    load: (player?: {
        readonly game: Game;
        restore: (data: unknown) => boolean;
    }) => SaveFileResult;
};
```

<a id="engine-SaveFileResult"></a>

### `SaveFileResult`

来自 `project-ultra`

导入只恢复内存。宿主可在玩家下一次主动保存时选择档位。

```ts
export type SaveFileResult = 'loaded' | 'invalid' | 'stale' | 'cancelled' | 'busy';
```

<a id="engine-SaveFileOutput"></a>

### `SaveFileOutput`

来自 `project-ultra`

输出使用 Game.save 的文件格式。没有浏览器偏好、作者草稿或其他档位。

```ts
export type SaveFileOutput = {
    state: 'ready';
    json: string;
} | {
    state: 'invalid' | 'size' | 'stale' | 'cancelled' | 'busy' | 'unavailable';
};
```

<a id="engine-writeSaveFile"></a>

### `writeSaveFile`

来自 `project-ultra`

导出当前可恢复进度，或明确指定的已有槽位。未接入本地存储也能导出当前进度。

- 参数 `slot`　传入槽位后绝不使用当前进度替代空档或坏档。战斗中的即时快照对应战前检查点。

```ts
export function writeSaveFile(game: Game, slot?: number): SaveFileOutput;
```

<a id="engine-readSaveFile"></a>

### `readSaveFile`

来自 `project-ultra`

预检一份玩家选择的 JSON。只读一次，展示的摘要与确认载入的数据隔离。

确认时传入播放器以重置交互状态。逻辑层程序可直接调用 load()。换场或已经读档后须重新预检。

```ts
export function readSaveFile(game: Game, text: string): SaveFilePreview;
```

## [src/engine/recruits.ts](../src/engine/recruits.ts)

<a id="engine-Recruit"></a>

### `Recruit`

来自 `project-ultra`

使用物种 ID 关联多场战斗，不依赖敌人在当前语言下的名字。

```ts
export interface Recruit {
  name: string;
  need: number;
  note?: string;
  forgiving?: boolean;
}
```

#### `need`

需要饶恕或安抚多少个同类。

#### `note`

招募后的图鉴说明。

#### `forgiving`

战胜后仍可招募。默认一旦击败或冻结一个同类就永久失去招募资格。

<a id="engine-Recruits"></a>

### `Recruits`

来自 `project-ultra`

项目的物种图鉴，以敌人的招募 ID 索引。

```ts
export type Recruits = Readonly<Record<string, Recruit>>;
```

<a id="engine-RecruitEntry"></a>

### `RecruitEntry`

来自 `project-ultra`

已知物种的结算统计；数值为本周目的累计结果。

```ts
export interface RecruitEntry extends Recruit, Record<Resolution, number> {
  id: string;
  count: number;
  state: 'unknown' | 'met' | 'joined' | 'lost';
}
```

<a id="engine-recruits"></a>

### `recruits`

来自 `project-ultra`

读取名册。返回独立快照，外部修改不会改变进度。

```ts
export function recruits(world: World, book?: Recruits): RecruitEntry[];
```

## [src/engine/replay.ts](../src/engine/replay.ts)

<a id="engine-WaveRun"></a>

### `WaveRun`

来自 `project-ultra`

从独立遭遇开头运行一波。固定 60 Hz 输入、120 Hz 物理，每次录制至多五分钟。

```ts
export class WaveRun {
  readonly project: Project;
  readonly encounter: string;
  readonly wave: number;
  readonly arena: Arena;
  readonly extensions: readonly Plugin[];
  constructor(project: Project, encounter: string, wave: number, extensions?: readonly Plugin[]);
  dispose(): void;
  static replay(project: Project, data: unknown, frame?: number, extensions?: readonly Plugin[]): WaveRun;
  get frames(): number;
  get total(): number | undefined;
  get hits(): number;
  get replaying(): boolean;
  get lastInput(): {
      held: Set<string>;
      pointer: {
          x: number;
          y: number;
      } | undefined;
  } | undefined;
  get canTakeOver(): boolean;
  takeOver(): boolean;
  get done(): boolean;
  get verified(): boolean | undefined;
  get result(): WaveMark;
  step(held?: ReadonlySet<string>, pointer?: Point): boolean;
  tape(): WaveTape | undefined;
}
```

#### `extensions`

创建时已明确安装的扩展。不会写进输入文件，也不随其他游戏实例的热装卸变化。

#### `constructor`

创建新的录制器。每次都调用项目波次工厂，确保闭包状态不与剧情或前一轮共享。

#### `dispose`

结束此次试跑，释放所有项目脚本、扩展和外部监听。已录制的输入仍可导出。

#### `replay`

校验并复制本地项目的输入，建立独立回放。

- 参数 `extensions`　本地已信任的运行时扩展。不会从回放文件加载脚本。
- 参数 `frame`　从头静默执行的帧数。0 表示第一帧之前。项目变更导致波次提前结束时停在实际末帧。
定位会重现脚本的闭包、随机序列和按键边沿。长录像可从 0 开始分批调用 step。

#### `frames`

已经执行的帧数。暂停和界面绘制不占帧。

#### `total`

回放时的总帧数。录制时尚未确定。

#### `hits`

本次累计受击次数。

#### `replaying`

true 表示当前由录像控制输入。

#### `lastInput`

刚执行的游戏动作与指针位置。返回副本，外部调试工具可以安全地标注或修改它。

#### `canTakeOver`

是否仍可从当前回放位置继续录制。短片段放完后只要波次未结束就能接手。

#### `takeOver`

原地从回放切换为录制，保留已经执行的输入前缀与完整战场。无可操作帧时返回 false。

在连续长按中间切换只保留已执行的长度。下一次 step 使用调用方传入的真实按键。

#### `done`

到达录像末尾、波次结束或达到时长限制。

#### `verified`

仅在回放完成后，报告顺序执行帧数和结束摘要是否相符。

#### `result`

当前帧可观察的战场摘要。

#### `step`

推进一帧。回放时忽略外部输入，完成后返回 false。

#### `tape`

导出至当前帧的录制，或回放使用的完整输入。尚未录下任何帧时返回 undefined。

## [src/engine/replay/tape.ts](../src/engine/replay/tape.ts)

<a id="engine-WaveMark"></a>

### `WaveMark`

来自 `project-ultra`

结果摘要。用于检测脚本或规则变更造成的可观察差异。

```ts
export interface WaveMark {
  time: number;
  x: number;
  y: number;
  hits: number;
  grazes: number;
  saved: number;
  tp: number;
  emitted: number;
  active: number;
  jumps: number;
}
```

<a id="engine-InputRun"></a>

### `InputRun`

来自 `project-ultra`

连续相同输入折叠成一行。依次是帧数、六个按键的位图与可选的指针坐标。

```ts
export type InputRun = readonly [
    ticks: number,
    buttons: number
] | readonly [
    ticks: number,
    buttons: number,
    x: number,
    y: number
];
```

<a id="engine-WaveTape"></a>

### `WaveTape`

来自 `project-ultra`

可序列化的波次输入。仅保留游戏动作、项目编号、波次与结束摘要。

```ts
export interface WaveTape {
  format: 'ultra.wave/1';
  project: string;
  encounter: string;
  wave: number;
  frames: number;
  runs: readonly InputRun[];
  result: WaveMark;
}
```

## [src/engine/sprite.ts](../src/engine/sprite.ts)

<a id="engine-SpriteFrame"></a>

### `SpriteFrame`

来自 `project-ultra`

单帧在纹理中的位置。trim 记录去掉透明边缘前的尺寸及裁切起点。

```ts
export interface SpriteFrame {
  x: number;
  y: number;
  w: number;
  h: number;
  trim?: Readonly<{
      x: number;
      y: number;
      w: number;
      h: number;
  }>;
}
```

<a id="engine-SpriteClips"></a>

### `SpriteClips`

来自 `project-ultra`

可交给 Animator 的图集动作字典。帧的 cue 与播放状态由动画器处理。

```ts
export type SpriteClips = Readonly<Record<string, Clip<SpriteFrame>>>;
```

<a id="engine-spriteGrid"></a>

### `spriteGrid`

来自 `project-ultra`

从等距网格取出一个动作，按行优先编号。可重用同一格。

- 参数 `grid`　帧宽、高和图集列数。格间距与外边距默认为零。
- 参数 `ids`　从零开始的播放顺序。
- 参数 `fps`　每秒帧数，默认 8。可用对象展开覆盖返回片段的 repeat、next 等选项。

```ts
export function spriteGrid(grid: {
    w: number;
    h: number;
    columns: number;
    spacing?: number;
    margin?: number;
}, ids: readonly number[], fps?: number): Clip<SpriteFrame>;
```

## [src/engine/stock.ts](../src/engine/stock.ts)

<a id="engine-InventoryOptions"></a>

### `InventoryOptions`

来自 `project-ultra`

对全队生效。按件计数，装备和重要物品单独管理。省略 inventory 时沿用无容量上限的旧背包。

```ts
export interface InventoryOptions {
  pocket?: number;
  storage?: number;
  overflow?: 'store' | 'refuse';
  access?: 'menu' | 'point' | 'custom';
}
```

#### `pocket`

随身容量。省略时不限制总件数。

#### `storage`

寄存容量。默认为零，此时不能寄存。

#### `overflow`

满载时默认尝试把多出来的部分寄存。refuse 仍可手动存取。

#### `access`

内置寄存入口，默认背包。point 在存档点开放，custom 由剧情主动打开。

<a id="engine-ItemPlacement"></a>

### `ItemPlacement`

来自 `project-ultra`

物品入账去向。仅不可重试的剧情发放会把超出容量的部分记在待领栏。

```ts
export interface ItemPlacement {
  readonly item: number;
  readonly pocket: number;
  readonly storage: number;
  readonly pending?: number;
}
```

#### `pending`

待领件数。未溢出时省略。

<a id="engine-Space"></a>

### `Space`

来自 `project-ultra`

一处物品栏的实测占用，容量省略时没有全队上限。

```ts
export interface Space {
  readonly used: number;
  readonly capacity?: number;
  readonly available: number;
}
```

<a id="engine-ItemStock"></a>

### `ItemStock`

来自 `project-ultra`

查看与操作队伍库存。查询无副作用，寄存和取出受 campaign:before 控制。

```ts
export interface ItemStock {
  readonly access: 'menu' | 'point' | 'custom';
  readonly pocket: Space;
  readonly storage: Space;
  stored(item: number): number;
  count(item: number, place?: 'pocket' | 'storage' | 'total'): number;
  plan(item: number, amount?: number): ItemPlacement | undefined;
  deposit(item: number, amount?: number): boolean;
  withdraw(item: number, amount?: number): boolean;
  pending(item: number): number;
  collect(item: number, amount?: number): boolean;
  give(item: number, amount?: number): boolean;
}
```

#### `access`

内置界面的寄存入口。脚本仍可另行开放。

#### `stored`

安全读取指定物品的寄存数量。

#### `count`

仅计算已入账数量。total 为随身与寄存之和，不含待领。

#### `plan`

预览整批入账。数量无效或两边都放不下时返回 undefined。

#### `deposit`

手动寄存，不会因为自动溢出设置为 refuse 而被拒绝。

#### `withdraw`

从寄存栏取回物品。不够或放不下时保留原状。

#### `pending`

剧情自动发放时因容量不足留下的件数。

#### `collect`

补领指定件数到随身栏。受交易拦截器控制，失败时保留全部待领数量。

#### `give`

在剧情中交出指定件数，不触发治疗。允许重要物品，不能直接从寄存或待领扣除。

## [src/engine/text-layout.ts](../src/engine/text-layout.ts)

<a id="engine-Letter"></a>

### `Letter`

来自 `project-ultra`

已排版字素，坐标相对于当前页正文起点。

```ts
export type Letter = Glyph & {
    x: number;
    y: number;
    index: number;
};
```

<a id="engine-TextArea"></a>

### `TextArea`

来自 `project-ultra`

由宿主提供测量函数，逻辑层不依赖 DOM 或字体文件。

```ts
export interface TextArea {
  width: number;
  lineHeight: number;
  rows: number;
  measure: (value: string) => number;
  balance?: boolean;
  keepParagraphs?: boolean;
}
```

#### `balance`

按作者手动断行分段，均衡页内短段的行宽。保留手动断点、页界和原有行数。

#### `keepParagraphs`

空行分隔的短段尽量整段翻页，页间不保留分隔空行。默认关闭。

<a id="engine-paginate"></a>

### `paginate`

来自 `project-ultra`

自动换行和分页，不改变字素样式、时间或声线。

西文单词尽量不拆开，中日文避开行首标点和行尾开括号。超长单词按字素折行。

```ts
export function paginate(glyphs: readonly Glyph[], area: TextArea): Letter[][];
```

## [src/engine/tiled.ts](../src/engine/tiled.ts)

<a id="engine-TileProperties"></a>

### `TileProperties`

来自 `project-ultra`

Tiled 基本属性，使用编辑器中的原始属性名。

```ts
export type TileProperties = Readonly<Record<string, string | number | boolean>>;
```

<a id="engine-TiledOptions"></a>

### `TiledOptions`

来自 `project-ultra`

给房间分配稳定标识，并将编辑器的脚本键映射到项目对话。

```ts
export interface TiledOptions {
  id: string;
  maxCells?: number;
  script?: (name: string, properties: TileProperties) => readonly Line[];
  patrol?: (id: string, properties: TileProperties) => Patrol | undefined;
  tilesets?: Readonly<Record<string, unknown>>;
  editable?: Readonly<Record<string, Gate & {
      solid?: readonly number[];
  }>>;
}
```

#### `maxCells`

可见图层的最大源格数，默认合计 4,194,304 格。块与块之间的空白不计。

#### `patrol`

用对象名和属性覆盖 NPC 的行走、警觉或冲刺参数。

#### `tilesets`

外部 TSJ 数据表，按 Tiled 中的 source 路径查找。

#### `editable`

按唯一图层名开启运行时改格。solid 填不带翻转位的全局编号。

<a id="engine-TileSet"></a>

### `TileSet`

来自 `project-ultra`

图集元数据。图片由渲染层按 firstgid 提供。

```ts
export interface TileSet {
  firstgid: number;
  columns: number;
  count?: number;
  margin: number;
  spacing: number;
  image?: string;
  animations?: Readonly<Record<number, TileAnimation>>;
}
```

#### `animations`

按图集的局部图块编号索引。

<a id="engine-TileLayer"></a>

### `TileLayer`

来自 `project-ultra`

图层的宽高以格为单位，偏移量以像素为单位。

```ts
export interface TileLayer {
  name: string;
  width: number;
  height: number;
  x: number;
  y: number;
  opacity: number;
  foreground: boolean;
  editable?: boolean;
  data: readonly number[];
  chunks?: TileChunks;
  parallax?: Point;
}
```

#### `editable`

读取运行时格子板上的变更。

#### `data`

有限层的行主序原图。分块层为空数组，统一读取用 tileAt。

#### `chunks`

无限地图的有符号格号与原图。x/y 仍标记 (0,0) 的像素位置。

#### `parallax`

含父图层组的相乘结果，省略时为 (1, 1)。

<a id="engine-TileMap"></a>

### `TileMap`

来自 `project-ultra`

room 交给游戏逻辑，其他字段供渲染。地图的宽高以像素为单位。

```ts
export interface TileMap {
  room: Room;
  origin?: Point;
  width: number;
  height: number;
  tileWidth: number;
  tileHeight: number;
  layers: TileLayer[];
  tilesets: TileSet[];
  parallaxOrigin?: Point;
}
```

#### `origin`

地图左上角世界像素，有限地图默认为 (0,0)。

#### `parallaxOrigin`

Tiled 地图指定的视差原点。

<a id="engine-importTiled"></a>

### `importTiled`

来自 `project-ultra`

导入对象层、图块层与嵌套图层组。需要一个 spawn 点。

- 参数 `data`　已解析的 Tiled JSON 地图。
- 参数 `options`　房间标识、脚本映射及可选的外部图集。
- **异常**　Error 不支持的坐标系、压缩层或无效几何数据。

```ts
export function importTiled(data: unknown, options: TiledOptions): TileMap;
```

<a id="engine-loadTiled"></a>

### `loadTiled`

来自 `project-ultra`

导入 TMJ 数组、Base64、zlib 和 gzip，也可传入自定义解码器。

逐块检查长度后解析，压缩数据始终来自调用者传入的对象。不请求路径或执行地图脚本。
- **异常**　Error 解码器不可用、编码无效、格数超限或地图结构错误。

```ts
export function loadTiled(data: unknown, options: TiledOptions & TiledDecoding): Promise<TileMap>;
```

<a id="engine-tileAt"></a>

### `tileAt`

来自 `project-ultra`

按原地图格号读取不可变图块，保留翻转位。范围外返回 undefined。运行中的改写值请读 world.tiles。

```ts
export function tileAt(layer: TileLayer, col: number, row: number): number | undefined;
```

<a id="engine-cameraFor"></a>

### `cameraFor`

来自 `project-ultra`

以目标为中心跟随，限制在地图边缘内，返回相机左上角整数像素位置。

```ts
export function cameraFor(map: TileMap, target: Point, width?: number, height?: number): Point;
```

## [src/engine/tiles/atlas.ts](../src/engine/tiles/atlas.ts)

<a id="engine-TileAnimation"></a>

### `TileAnimation`

来自 `project-ultra`

图集动画编译成累计毫秒时间，endMs 为帧终点，不含该时刻。

```ts
export interface TileAnimation {
  durationMs: number;
  frames: readonly {
      id: number;
      endMs: number;
  }[];
}
```

<a id="engine-tileFrame"></a>

### `tileFrame`

来自 `project-ultra`

在给定游戏时间采样图块动画。普通图块直接返回原编号。

- 参数 `set`　图集，来自 importTiled。
- 参数 `local`　图块局部编号，已减去 firstgid。
- 参数 `seconds`　当前逻辑时间，单位为秒，支持暂停、重放和跳帧。
- **返回值**　同一图集中的局部编号，不递归播放引用的另一段动画。

```ts
export function tileFrame(set: TileSet, local: number, seconds: number): number;
```

## [src/engine/tiles/binding.ts](../src/engine/tiles/binding.ts)

<a id="engine-TileRule"></a>

### `TileRule`

来自 `project-ultra`

条件成立时覆盖这些格子。没有匹配规则时回到地图原值，显式写 0 表示擦除。

```ts
export interface TileRule extends Gate {
  edits: readonly TileEdit[];
}
```

<a id="engine-TileBinding"></a>

### `TileBinding`

来自 `project-ultra`

持续跟随当前房间的地形绑定。dispose 只停止监听，已提交的改动仍保留。

```ts
export interface TileBinding {
  readonly disposed: boolean;
  readonly pending: boolean;
  refresh: (force?: boolean) => void;
  dispose: () => void;
}
```

#### `pending`

true 表示上次更新被拦截。下一次触发或手动刷新时再试。

#### `refresh`

重新计算条件。force 为 true 时重新应用所有规则，覆盖手工改格。

<a id="engine-bindTiles"></a>

### `bindTiles`

来自 `project-ultra`

按声明顺序叠加地形规则。开场立即计算，之后只在受管格的目标值变化时写入。

- 参数 `owner`　额外限定本次绑定的拥有者，如插件、物件或演出。
- 参数 `world`　绑定当前房间，离开或恢复存档后自动释放。跨房间使用 PluginKit.forRooms 安装。
- 参数 `rules`　同一层同一格可由多条规则控制，最后一条满足条件的规则优先。
- 参数 `options`　默认在 script:after 和 memory:change 后刷新，也可以换成项目自己的事件。
- **返回值**　手动刷新和解除绑定的控制器。所有改动仍经过 tile:before 校验与拦截。

```ts
export function bindTiles(owner: GameScope, world: World, rules: readonly TileRule[], options?: QueryTriggers<GameEvents>): TileBinding;
```

## [src/engine/tiles/board.ts](../src/engine/tiles/board.ts)

<a id="engine-TileBoard"></a>

### `TileBoard`

来自 `project-ultra`

房间格子接口。通过 world.tiles 操作当前房间或用 world.grid(id) 修改其他房间。

```ts
export interface TileBoard {
  readonly room: string;
  readonly revision: number;
  get(layer: string, col: number, row: number): number | undefined;
  at(layer: string, point: Point): TileCell | undefined;
  bounds(layer: string, col: number, row: number): Rect | undefined;
  paint(edits: readonly TileEdit[]): boolean;
  fill(layer: string, area: Rect, value?: number): boolean;
}
```

#### `revision`

每批实际变化只递增一次，读档后重新计数。

#### `get`

图层或格子不存在时返回 undefined。空格返回 0。

#### `at`

从世界坐标求格子。每格包含左、上边界。

#### `bounds`

返回格子对应的世界像素矩形。

#### `paint`

一次改多层。全批校验后提交，重复坐标、越界、被拦截或对应存档已过期时返回 false。

#### `fill`

按列、行和格数填满矩形。省略 value 表示恢复。

<a id="engine-TileChange"></a>

### `TileChange`

来自 `project-ultra`

每批变化的原始值、当前值和格子位置。

```ts
export interface TileChange extends TileCell {
  previous: number;
}
```

<a id="engine-TileRequest"></a>

### `TileRequest`

来自 `project-ultra`

可修改的一批图块更新。

```ts
export interface TileRequest {
  world: World;
  board: TileBoard;
  edits: TileEdit[];
}
```

<a id="engine-TileCrossing"></a>

### `TileCrossing`

来自 `project-ultra`

主角走过的格子。target 为图层名。

```ts
export interface TileCrossing {
  world: World;
  board: TileBoard;
  cell: TileCell;
}
```

## [src/engine/tiles/chunks.ts](../src/engine/tiles/chunks.ts)

<a id="engine-TileChunk"></a>

### `TileChunk`

来自 `project-ultra`

左上角的格号与块尺寸。data 从左至右逐行排列，保留 GID 的全部高位标志。

```ts
export interface TileChunk {
  x: number;
  y: number;
  width: number;
  height: number;
  data: readonly number[] | Uint32Array;
}
```

<a id="engine-TileChunks"></a>

### `TileChunks`

来自 `project-ultra`

只保存有来源的行段。行内按起点二分查找，两个远端小岛之间不分配背景数组。

构造时复制并检查原图。后续变化交给 TileBoard，读档时可复用同一份原图。

```ts
export class TileChunks {
  readonly bounds: Readonly<Rect>;
  constructor(chunks: readonly TileChunk[], bounds?: Rect);
  get(col: number, row: number): number | undefined;
  each(visit: (col: number, row: number, value: number) => void): void;
}
```

#### `constructor`

- 参数 `chunks`　不相交的矩形块，可乱序且尺寸各异。
- 参数 `bounds`　可选的完整编辑范围，单位为格，须包含全部矩形块。空图层需要给定范围。

#### `get`

参数是原地图中的有符号格号。空格和缺块返回 0，超出编辑范围返回 undefined。

#### `each`

遍历原图非零格以建立碰撞索引，耗时只和实际提供的图块数有关。

## [src/engine/tiles/data.ts](../src/engine/tiles/data.ts)

签名中使用的本地类型

```ts
export type TileReader = (layer: Json, part: Json, cols: number, rows: number) => number[];
```

<a id="engine-TiledDecoding"></a>

### `TiledDecoding`

来自 `project-ultra`

单次地图加载的解码选项。

```ts
export interface TiledDecoding {
  decompress?: (codec: string, input: Uint8Array, expected: number) => Uint8Array | Promise<Uint8Array>;
}
```

#### `decompress`

主动提供 zstd 等解码器。传入编解码名称、压缩数据和声明的原始字节数，必须返回恰好这些字节。

## [src/engine/tiles/surface.ts](../src/engine/tiles/surface.ts)

<a id="engine-TilePlane"></a>

### `TilePlane`

来自 `project-ultra`

格子尺寸按世界像素表示。data 为含翻转标志的无符号 32 位行主序数组，省略时铺满 0。

```ts
export interface TilePlane extends Gate {
  id: string;
  cols: number;
  rows: number;
  tileWidth: number;
  tileHeight: number;
  x?: number;
  y?: number;
  data?: readonly number[];
  chunks?: TileChunks;
  solid?: readonly number[];
}
```

#### `x`

原地图 (0, 0) 格子左上角的世界像素坐标。分块地图的最小格号可以是负数。

#### `chunks`

与 data 互斥。cols、rows 对应 bounds.w、bounds.h，保留原图有符号格号。

#### `solid`

阻挡移动和视线的图块编号，忽略 Tiled 的四个高位标志。条件只控制阻挡。

<a id="engine-TileCell"></a>

### `TileCell`

来自 `project-ultra`

列和行从零起算。value 保留翻转位，gid 是不带标志的编号。

```ts
export interface TileCell {
  layer: string;
  col: number;
  row: number;
  value: number;
  gid: number;
}
```

<a id="engine-TileEdit"></a>

### `TileEdit`

来自 `project-ultra`

将单格设为空地用 0，省略 value 还原该格原图。

```ts
export interface TileEdit {
  layer: string;
  col: number;
  row: number;
  value?: number;
}
```

<a id="engine-TileDelta"></a>

### `TileDelta`

来自 `project-ultra`

存档只记录与该房间原图不同的格子。

```ts
export interface TileDelta extends Required<TileEdit> {
  room: string;
}
```

## [src/engine/tiles/view.ts](../src/engine/tiles/view.ts)

<a id="engine-tileWindow"></a>

### `tileWindow`

来自 `project-ultra`

相机和视差作用后的 (0,0) 格子位置与可见格号范围。右、下边界不含在范围内。

- 参数 `camera`　相机左上角的世界像素。

```ts
export function tileWindow(map: TileMap, layer: TileLayer, camera: Point, width?: number, height?: number): {
    x: number;
    y: number;
    left: number;
    top: number;
    right: number;
    bottom: number;
};
```

<a id="engine-TileHit"></a>

### `TileHit`

来自 `project-ultra`

一次指针取样，可将 layer.name、col、row 直接交给 world.tiles.paint。

```ts
export interface TileHit {
  layer: TileLayer;
  col: number;
  row: number;
  value: number;
  gid: number;
  screen: Rect;
}
```

#### `value`

当前有效的图块编号，value 保留翻转位，gid 已清除翻转位。

#### `screen`

图块在视口中的完整像素矩形，可能部分位于屏幕外。

<a id="engine-PickTilesOptions"></a>

### `PickTilesOptions`

来自 `project-ultra`

视口和可选的运行时改格数据。includeEmpty 允许在块间的空格落笔。

```ts
export interface PickTilesOptions {
  width?: number;
  height?: number;
  board?: TileBoard;
  includeEmpty?: boolean;
}
```

<a id="engine-pickTiles"></a>

### `pickTiles`

来自 `project-ultra`

从最上层前景到最底层查找点击的格子。按格取样，不检查图集透明像素。

- 参数 `point`　逻辑视口中的指针位置。浏览器客户端坐标需先按画布的显示比例换算。
- **返回值**　每层至多一个结果。边界使用左闭右开、上闭下开。

```ts
export function pickTiles(map: TileMap, camera: Point, point: Point, options?: PickTilesOptions): TileHit[];
```

## [src/engine/touch.ts](../src/engine/touch.ts)

<a id="engine-PadMapping"></a>

### `PadMapping`

来自 `project-ultra`

把触点转换为两个可独立按住的动作。返回空对象进入死区。

- 参数 `x`　横向位置，左边缘为 -1，右边缘为 1，捕获后的拖动可越界。
- 参数 `y`　纵向位置，顶部为 -1，底部为 1。
- 参数 `bounds`　本次取样时面板的 CSS 矩形。
- 参数 `event`　原始指针事件，可按触控笔、手指或鼠标调整映射。

```ts
export type PadMapping = (x: number, y: number, bounds: DOMRectReadOnly, event: PointerEvent) => {
    x?: string;
    y?: string;
};
```

## [src/engine/transactions.ts](../src/engine/transactions.ts)

<a id="engine-Quote"></a>

### `Quote`

来自 `project-ultra`

按商品目录项或治疗服务报价。原价不随插件变化。

```ts
export type Quote = {
    campaign: Campaign;
    shop: Shop;
    original: number;
} & ({
    kind: 'buy' | 'sell';
    stock: number;
    product: Readonly<Product>;
} | {
    kind: 'heal';
});
```

<a id="engine-Transaction"></a>

### `Transaction`

来自 `project-ultra`

交易快照。装备与物品的编号相对于项目目录，商店行号相对于当前商店。

```ts
export type Transaction = Readonly<{
    kind: 'buy' | 'sell';
    stock: number;
    price: number;
    product: Readonly<Product>;
    placement?: ItemPlacement;
    from?: 'storage';
} | {
    kind: 'restock';
    id: string;
    count: number;
} | {
    kind: 'exchange';
    receipt: ExchangeReceipt;
} | {
    kind: 'heal';
    price: number;
} | {
    kind: 'use';
    item: number;
    hero: number;
} | {
    kind: 'equip' | 'unequip';
    hero: number;
    gear: number;
    slot: Slot;
    previous?: number;
} | {
    kind: 'reward';
    reward: Readonly<Reward>;
    placement?: ItemPlacement;
} | {
    kind: 'deposit' | 'withdraw' | 'collect' | 'give';
    item: number;
    count: number;
}>;
```

<a id="engine-CampaignEvents"></a>

### `CampaignEvents`

来自 `project-ultra`

before 可否决整个请求，after 只在真正扣款或修改资源后派发一次。target 为 kind。

```ts
export interface CampaignEvents {
  'campaign:before': {
      campaign: Campaign;
      action: Transaction;
  };
  'campaign:after': {
      campaign: Campaign;
      action: Transaction;
  };
}
```

#### `'campaign:before'`

准备结算交易、奖励、道具或装备。可拒绝整笔操作。

#### `'campaign:after'`

交易已提交并解锁。此时可以安全发起下一笔。

## [src/engine/typewriter.ts](../src/engine/typewriter.ts)

<a id="engine-Glyph"></a>

### `Glyph`

来自 `project-ultra`

一个字素的显示时间、声线和当前的演出标记。

```ts
export interface Glyph {
  value: string;
  color: string;
  time: number;
  voice: number;
  silent?: boolean;
  face?: string;
  shake?: number;
  wave?: number;
}
```

#### `face`

肖像表情键，由作者的肖像画笔处理。

#### `shake`

摇动与波浪振幅，单位为逻辑像素。

<a id="engine-plainSpeech"></a>

### `plainSpeech`

来自 `project-ultra`

去掉逐字器实际消耗的标记，绑定变量取静态缺省值，普通插值变量、未知标记和换行保留。

```ts
export function plainSpeech(text: string): string;
```

<a id="engine-validSpeechMarkup"></a>

### `validSpeechMarkup`

来自 `project-ultra`

发布前检查对白是否含未识别的花括号标记。与逐字播放共用标记语法。

```ts
export function validSpeechMarkup(text: string): boolean;
```

<a id="engine-typeset"></a>

### `typeset`

来自 `project-ultra`

将对白编译为按时显示的字素。可标记等待、颜色、声线、语速、表情、抖动与波浪。

只接受声明的标签，未知标记按原文显示。不执行作者传入的脚本。时间单位为秒。

```ts
export function typeset(source: string, rate?: number, voice?: number): Glyph[];
```

<a id="engine-spokenBetween"></a>

### `spokenBetween`

来自 `project-ultra`

帧间跨过多个字时只播放末个有声字。跳过空白、标点、表情和静默段。

```ts
export function spokenBetween(glyphs: readonly Glyph[], from: number, to: number): Glyph | undefined;
```

<a id="engine-glyphOffset"></a>

### `glyphOffset`

来自 `project-ultra`

根据字序和时钟计算整像素偏移，暂停时与重绘时均保持相同的画面。

```ts
export function glyphOffset(glyph: Glyph, index: number, time: number): {
    x: number;
    y: number;
};
```

## [src/engine/view/director.ts](../src/engine/view/director.ts)

<a id="engine-CameraShot"></a>

### `CameraShot`

来自 `project-ultra`

无条件镜头参加手动轮换。第一项为默认镜头，条件镜头按顺序取最后一项命中。

```ts
export interface CameraShot<T> {
  id: string;
  pose: Partial<CameraPose>;
  duration?: number;
  ease?: CameraMove['ease'];
  when?: (context: T) => boolean;
  lock?: boolean;
}
```

#### `pose`

每个镜头从标准平面补全，避免上一个镜头的旋转意外残留。

#### `lock`

条件被选中时暂时禁止玩家轮换。插件仍可用直接切换命令。

<a id="engine-CameraDirector"></a>

### `CameraDirector`

来自 `project-ultra`

在相机轨道上管理命名镜头。区域进入、剧情改变和玩家切换都可被 camera:before 拦截。

```ts
export class CameraDirector<T> {
  readonly rig: CameraRig;
  constructor(rig: CameraRig, shots: readonly CameraShot<T>[]);
  get current(): string;
  get matched(): string;
  get choices(): readonly string[];
  update(context: T, snap?: boolean): boolean;
  select(id: string, snap?: boolean): boolean;
  cycle(direction?: 1 | -1): boolean;
  save(): {
      version: number;
      automatic: string;
      active: string;
      rig: {
          version: number;
          pose: {
              z: number;
              x: number;
              y: number;
              cx: number;
              cy: number;
              yaw: number;
              tilt: number;
              roll: number;
              zoom: number;
              perspective: number;
          };
          shot: string;
          motion: {
              id: string;
              from: {
                  z: number;
                  x: number;
                  y: number;
                  cx: number;
                  cy: number;
                  yaw: number;
                  tilt: number;
                  roll: number;
                  zoom: number;
                  perspective: number;
              };
              to: {
                  z: number;
                  x: number;
                  y: number;
                  cx: number;
                  cy: number;
                  yaw: number;
                  tilt: number;
                  roll: number;
                  zoom: number;
                  perspective: number;
              };
              elapsed: number;
              duration: number;
              ease: NonNullable<"linear" | "hold" | "in" | "out" | "smooth" | undefined>;
          } | null;
      };
  };
  restore(input: unknown): boolean;
}
```

#### `current`

最近一次接受的逻辑镜头。轨道事件可单独修改实际镜头参数。

#### `matched`

自动匹配的镜头。与手动选择分开保存，跨越条件边界后恢复自动控制。

#### `choices`

玩家当前可轮换的镜头，包括命中的区域镜头。

#### `update`

重新评估一次条件。未改变时不重启动画，已被拦截的请求不会每帧重试。

#### `select`

按名称发起一次切换。可用于剧情抢镜、强制回位或重新执行被拒的命令。

#### `cycle`

轮换时忽略未满足条件的镜头，不能绕过锁定。

#### `save`

保存自动匹配结果、实际选择和过渡进度。不要同时给同一轨道重复绑定快照。

#### `restore`

先校验逻辑镜头，再恢复轨道。未识别的名称和无效进度不能破坏正在播放的镜头。

## [src/engine/view/events.ts](../src/engine/view/events.ts)

<a id="engine-CameraMove"></a>

### `CameraMove`

来自 `project-ultra`

可以改写的镜头请求。未给出的属性沿用发起时的状态。

```ts
export interface CameraMove {
  camera: CameraRig;
  id: string;
  to: Partial<CameraPose>;
  duration: number;
  ease: NonNullable<Keyframe[2]>;
}
```

<a id="engine-CameraFrame"></a>

### `CameraFrame`

来自 `project-ultra`

镜头移动进度。progress 为线性时间比例，pose 为应用缓动后的基准位姿。

```ts
export interface CameraFrame {
  camera: CameraRig;
  id: string;
  pose: Readonly<CameraPose>;
  progress: number;
}
```

<a id="engine-CameraEvents"></a>

### `CameraEvents`

来自 `project-ultra`

每台相机使用自己的事件目标，不受反复渲染或多视口数量影响。

```ts
export interface CameraEvents {
  'camera:bind': {
      world: World;
      view: WorldCamera;
  };
  'camera:input': CameraInput;
  'camera:aim': {
      camera: CameraRig;
      subject: string;
      point: Point3;
  };
  'camera:before': CameraMove;
  'camera:start': CameraFrame;
  'camera:step': CameraFrame;
  'camera:end': CameraFrame & {
      reason: 'complete' | 'replaced' | 'cancelled';
  };
}
```

#### `'camera:bind'`

当前房间已注册一台可访问的镜头。房间退出或镜头释放时撤销。

#### `'camera:input'`

手动切换视角之前，可改写方向或取消。

#### `'camera:aim'`

跟随器取样前可改写目标的三维坐标，取消则这一次保持焦点。

#### `'camera:before'`

转场开始前。可改写目标、时长或缓动，也可取消并保留已有过渡。

#### `'camera:start'`

已接收一次新的相机动作。

#### `'camera:step'`

镜头经过一个实际模拟步。投影和屏幕拾取不会推进进度。

#### `'camera:end'`

镜头到位、被新请求接替或主动停止。reason 区分三种结果。

## [src/engine/view/follow.ts](../src/engine/view/follow.ts)

签名中使用的本地类型

```ts
type Axis = (typeof axes)[number];
type Range = readonly [number, number];
```

<a id="engine-FollowOptions"></a>

### `FollowOptions`

来自 `project-ultra`

设置跟拍余量、平滑时间和各轴边界。距离使用世界坐标，时间使用秒。

```ts
export interface FollowOptions {
  margin?: Partial<Point3>;
  halfLife?: number;
  limits?: Partial<Record<Axis, Range>>;
}
```

#### `margin`

每个轴允许停留的半宽。目标仍在范围内时，理想焦点不动。

#### `halfLife`

平滑追赶剩余距离的一半所需秒数。默认 0 表示立即就位。

#### `limits`

限制焦点坐标而非可见范围。可只限制某一个轴，或固定该轴。

<a id="engine-CameraFollow"></a>

### `CameraFollow`

来自 `project-ultra`

先让宽容区跟随目标，再对理想焦点做指数平滑。位置只在 step 与 snap 中推进。

每个镜头独占一个实例。调用方可从脚底、路径、关节或多个演员的重心计算目标。

```ts
export class CameraFollow {
  readonly halfLife: number;
  constructor(start: Position3, options?: FollowOptions);
  get point(): {
      z: number;
      x: number;
      y: number;
  };
  snap(to: Position3): {
      z: number;
      x: number;
      y: number;
  };
  step(target: Position3, dt: number): Point3;
  save(): {
      version: number;
      point: {
          z: number;
          x: number;
          y: number;
      };
      goal: {
          z: number;
          x: number;
          y: number;
      };
  };
  restore(input: unknown): boolean;
}
```

#### `point`

当前平滑后的坐标副本。读值不会触发额外跟随。

#### `snap`

切图或瞬移时同时重置理想位置与当前焦点。

#### `step`

dt 以秒为单位。0 不采样新位置。有限边界按各轴分别钳制。

#### `restore`

恢复前验证两个焦点和全部范围，失败不会留下半份状态。

## [src/engine/view/projection.ts](../src/engine/view/projection.ts)

<a id="engine-Point3"></a>

### `Point3`

来自 `project-ultra`

世界空间的三维点。

```ts
export interface Point3 extends Point {
  z: number;
}
```

<a id="engine-Position3"></a>

### `Position3`

来自 `project-ultra`

省略 z 的地图坐标位于地面。

```ts
export type Position3 = Point & {
    z?: number;
};
```

<a id="engine-CameraPose"></a>

### `CameraPose`

来自 `project-ultra`

焦点 (x,y,z) 投到屏幕 (cx,cy)。perspective 是观察距离的倒数，0 为正交，1/800 表示 800 像素。

```ts
export type CameraPose = Point3 & {
    cx: number;
    cy: number;
    yaw: number;
    tilt: number;
    roll: number;
    zoom: number;
    perspective: number;
};
```

<a id="engine-Projected"></a>

### `Projected`

来自 `project-ultra`

屏幕点。depth 越大越靠近观察者，scale 是该深度下的每单位像素数。

```ts
export interface Projected extends Point {
  depth: number;
  scale: number;
}
```

<a id="engine-PickRay"></a>

### `PickRay`

来自 `project-ultra`

过焦平面的拾取射线。dir 指向相机，沿射线的参数是有符号的 depth。

```ts
export interface PickRay {
  origin: Point3;
  dir: Point3;
}
```

<a id="engine-flatView"></a>

### `flatView`

来自 `project-ultra`

768 × 432 等比平面视图，原地图世界坐标与屏幕像素一一对应。

```ts
export const flatView: Readonly<CameraPose>;
```

<a id="engine-Projection"></a>

### `Projection`

来自 `project-ultra`

可供渲染、输入和无图形环境共同使用的不可变相机快照。

```ts
export class Projection {
  readonly pose: Readonly<CameraPose>;
  constructor(options?: Partial<CameraPose>);
  local(p: Position3): Point3;
  project(p: Position3): Projected | undefined;
  projectInto(p: Position3, out: Projected): boolean;
  polygon(vertices: readonly Position3[], viewport?: Rect): Projected[];
  groundDirection(at: Position3, input: Point): Point | undefined;
  ray(pixel: Point): PickRay;
  unproject(pixel: Point, axis?: keyof Point3, value?: number): Point3 | undefined;
}
```

#### `local`

从世界坐标换到相机的右、下、前基底，尚未做透视除法。

#### `project`

近裁剪面之后的点不可投影。屏幕之外但在镜头前的点仍返回坐标。

#### `projectInto`

将投影写入可复用的结果槽。点无效或在近面之后时返回 false，保留槽内原值。

#### `polygon`

对凸多边形先裁近面再裁视口。跨过相机的面不会反转或出现无穷坐标。

#### `groundDirection`

把摇杆或按键的屏幕方向换成地表方向，保留世界速度。

在角色脚底计算透视投影的局部斜率。平面侧向退化或角色在近面之后时返回 undefined。

#### `ray`

产生可与任意三维物体相交的射线。正交相机的所有射线平行。

#### `unproject`

逆投影到固定坐标平面。默认取地板 z=0，侧视可用 y 或 x。平行、背后与不可见位置返回 undefined。

## [src/engine/view/rig.ts](../src/engine/view/rig.ts)

签名中使用的本地类型

```ts
type Ease = CameraMove['ease'];
```

<a id="engine-CameraOptions"></a>

### `CameraOptions`

来自 `project-ultra`

默认只在地图模拟时运动。传 false 改为手动 step，或选择任意多个场景时钟。

```ts
export interface CameraOptions {
  id?: string;
  pose?: Partial<CameraPose>;
  phases?: readonly SimulationPhase[] | false;
}
```

<a id="engine-CameraRig"></a>

### `CameraRig`

来自 `project-ultra`

在一个事件作用域内控制任意画面或视口，可作为 world.snapshots 的组件。

```ts
export class CameraRig {
  readonly scope: GameScope;
  readonly id: string;
  readonly effects: Pipeline<CameraPose, CameraRig>;
  constructor(owner: GameScope, options?: CameraOptions);
  get pose(): CameraPose;
  get shot(): string;
  get moving(): boolean;
  get progress(): number;
  aim(subject: string, at: Position3): import("./projection.ts").Point3 | undefined;
  projection(): Projection;
  move(id: string, to: Partial<CameraPose>, duration?: number, ease?: Ease): boolean;
  step(dt: number): void;
  stop(complete?: boolean): boolean;
  save(): {
      version: number;
      pose: {
          z: number;
          x: number;
          y: number;
          cx: number;
          cy: number;
          yaw: number;
          tilt: number;
          roll: number;
          zoom: number;
          perspective: number;
      };
      shot: string;
      motion: {
          id: string;
          from: {
              z: number;
              x: number;
              y: number;
              cx: number;
              cy: number;
              yaw: number;
              tilt: number;
              roll: number;
              zoom: number;
              perspective: number;
          };
          to: {
              z: number;
              x: number;
              y: number;
              cx: number;
              cy: number;
              yaw: number;
              tilt: number;
              roll: number;
              zoom: number;
              perspective: number;
          };
          elapsed: number;
          duration: number;
          ease: NonNullable<"linear" | "hold" | "in" | "out" | "smooth" | undefined>;
      } | null;
  };
  restore(raw: unknown): boolean;
  dispose(): void;
}
```

#### `pose`

叠加表现效果之前的位姿，可用于保存、计算和过场衔接。

#### `shot`

最近接收的镜头动作标识。

#### `aim`

拷贝目标坐标并交给事件拦截。跟随脚本应在逻辑步内调用，绘制不发起取样。

#### `projection`

在同一帧重用返回值，使画面与拾取使用完全一致的投影。

#### `move`

立即切换或从当前状态开始过渡。角度按作者给出的弧度插值，可执行多圈旋转。

#### `step`

手动推进时以秒为单位，在自动时钟下无需调用。

#### `stop`

停在当前画面，或直接完成剩余转场。

#### `save`

可直接绑定到场景快照。只包含数值、动作和进度，不序列化变换函数。

#### `restore`

恢复验证过的相机状态，不重放已经经过的开始或结束事件。

## [src/engine/view/transform.ts](../src/engine/view/transform.ts)

<a id="engine-Pose3"></a>

### `Pose3`

来自 `project-ultra`

围绕 pivot 缩放并依次绕本地 x、y、z 轴旋转，最后平移。角度为弧度。

```ts
export interface Pose3 {
  x?: number;
  y?: number;
  z?: number;
  rotation?: Partial<Point3>;
  pivot?: Position3;
  scale?: number;
}
```

<a id="engine-Transform3"></a>

### `Transform3`

来自 `project-ultra`

不可变的局部到世界变换。子物件继承父物件的平移、朝向与统一缩放。

```ts
export class Transform3 {
  readonly scale: number;
  constructor(pose?: Pose3, parent?: Transform3);
  child(pose: Pose3): Transform3;
  rotate(p: Position3, out?: Point3): Point3;
  unrotate(p: Position3, out?: Point3): Point3;
  apply(p: Position3, out?: Point3): Point3;
  inverse(p: Position3, out?: Point3): Point3;
}
```

#### `child`

挂接一个局部姿势，不会改变原变换。

#### `rotate`

只旋转方向。忽略平移与缩放，可用于法线。

#### `unrotate`

把世界方向旋回局部轴，不改变长度。

#### `apply`

变换局部点。可传入已有缓冲，也可原地更新。

#### `inverse`

例如把 PixelStage.pick 的世界交点还原到模型空间。

## [src/engine/view/world-camera.ts](../src/engine/view/world-camera.ts)

<a id="engine-SurfaceHit"></a>

### `SurfaceHit`

来自 `project-ultra`

视口里的可见表面，可以来自像素舞台或自定义渲染器。

```ts
export interface SurfaceHit {
  id?: string;
  screen: Point;
  world: Point3;
  depth: number;
}
```

<a id="engine-WorldPick"></a>

### `WorldPick`

来自 `project-ultra`

point 是原点击位置，ground 是投向 z=0 的交点，hit 是屏幕上看见的物件。

```ts
export interface WorldPick {
  view: WorldCamera;
  world: World;
  point: Point;
  ground?: Point3;
  hit?: SurfaceHit;
  object?: string;
}
```

#### `object`

拦截器可将一个装饰件重定向到它所属的交互对象。

<a id="engine-CameraInput"></a>

### `CameraInput`

来自 `project-ultra`

切换机位前的请求。方向 1 表示下一项，-1 表示上一项，可按输入来源过滤。

```ts
export interface CameraInput {
  view: WorldCamera;
  direction: 1 | -1;
  source: 'key' | 'pointer' | 'script';
}
```

<a id="engine-ViewOptions"></a>

### `ViewOptions`

来自 `project-ultra`

将房间相机接到当前绘制结果和表面拾取器，供指针交互使用。

```ts
export interface ViewOptions {
  projection?: () => Projection;
  pick?: (x: number, y: number) => SurfaceHit | undefined;
}
```

#### `projection`

可返回当前屏幕已绘制的投影，避免在点击时重新采样镜头效果。

<a id="engine-worldCamera"></a>

### `worldCamera`

来自 `project-ultra`

获取已绑定的视口。省略名称时返回当前场景最先注册的视口。

```ts
export function worldCamera(world: World, id?: string): WorldCamera | undefined;
```

<a id="engine-WorldCamera"></a>

### `WorldCamera`

来自 `project-ultra`

把命名镜头组接到当前房间。离开房间或销毁轨道自动撤下绑定。

```ts
export class WorldCamera {
  readonly id: string;
  readonly director: CameraDirector<World>;
  readonly world: World;
  readonly scope: GameScope;
  constructor(world: World, director: CameraDirector<World>, options?: ViewOptions);
  projection(): Projection;
  cycle(direction?: 1 | -1, source?: CameraInput['source']): boolean;
  pick(point: Point): WorldPick | undefined;
  tap(point: Point, accept?: (value: WorldPick) => boolean): boolean;
  dispose(): void;
}
```

#### `projection`

优先返回最后一次已显示的镜头。

#### `cycle`

手动切镜。处理后的方向仍要遵守导演的锁定。

#### `pick`

只查位置，不执行事件。可用于悬停预览。

#### `tap`

发送可取消的拾取。返回 true 表示已消费这次输入，调用方无需再补发确认键。

#### `dispose`

单独移除视口，轨道可转交给另一个场景继续使用。

## [src/engine/world.ts](../src/engine/world.ts)

<a id="engine-WorldSave"></a>

### `WorldSave`

来自 `project-ultra`

可直接 JSON 序列化的进度。版本号用于拒绝不兼容的存档。

```ts
export interface WorldSave {
  version: 1;
  room: string;
  hero: Point & {
      dir: Direction;
  };
  trail: Footprint[];
  escorts?: FollowerSave[];
  flags: string[];
  variables?: Record<string, number>;
  conversation?: Cursor;
  agents?: AgentSave[];
  components?: SceneData;
  objects?: ObjectChange[];
  tiles?: TileDelta[];
  speaker?: Entity | 'base';
}
```

#### `escorts`

当前房间内暂离队列的成员。缺省时全部按足迹跟随。

<a id="engine-WorldContext"></a>

### `WorldContext`

来自 `project-ultra`

宿主可共享事件总线、脚本记忆，并推迟首次入场到所有插件装载之后。

```ts
export interface WorldContext {
  owner?: Lifetime;
  events?: GameBus;
  memory?: Memory;
  deferStart?: boolean;
  prefabs?: Prefabs;
}
```

<a id="engine-World"></a>

### `World`

来自 `project-ultra`

在房间中移动队伍、推进对话、请求遭遇。关卡数据由调用者提供。

<details>
<summary>展开完整声明</summary>

```ts
export class World {
  readonly i18n: I18n;
  get tiles(): TileBoard;
  grid(room: string): TileBoard | undefined;
  readonly events: GameBus;
  readonly memory: Memory;
  readonly interactions: Pipeline<Interaction, {
      world: World;
      npc: NPC;
      distance: number;
  }>;
  readonly bodies: Pipeline<Rect | null, {
      world: World;
      npc: Readonly<NPC>;
      room?: string;
  }>;
  readonly formation: Pipeline<readonly Readonly<Actor>[], World>;
  get snapshots(): SceneSnapshots;
  get active(): boolean;
  get scene(): GameScope;
  get interlocutor(): string | undefined;
  get lineRevision(): number;
  constructor(rooms: readonly Room[], followerCount?: number, grant?: (reward: Reward) => void, i18n?: I18n, signal?: SignalSink, context?: WorldContext);
  activate(reason?: 'start' | 'travel' | 'restore', from?: string): void;
  get room(): Room;
  get navigation(): import("./index.ts").Navigation;
  get hero(): Readonly<Actor>;
  get followers(): readonly Readonly<Actor>[];
  orderFollower(index: number, order: FollowerOrder): boolean;
  followerPath(from: Point, to: Point): Point[];
  followerStatus(index: number): import("./index.ts").FollowerStatus | undefined;
  regroup(direction?: Direction): void;
  get trail(): readonly Readonly<Footprint>[];
  get npcs(): readonly NPC[];
  selectObjects<T>(map: (npc: NPC, definition: Readonly<NPC>) => T): T[];
  obstacle(point: Point, from?: Point): import("./index.ts").Obstacle | undefined;
  landing(id: string, candidates?: Iterable<Readonly<Point>>): Point | undefined;
  agent(id: string): Readonly<AgentSave> | undefined;
  npcFacing(npc: NPC): Direction | undefined;
  orderNpc(id: string, command: NpcCommand): boolean;
  npcStatus(id: string): import("./index.ts").NpcStatus | undefined;
  registerPrefab(key: string, factory: Prefab): () => void;
  entity(id: string, room?: string): Entity | undefined;
  place(value: Omit<Entity, 'room'> & {
      room?: string;
  }): boolean;
  spawn(value: Omit<Entity, 'room'> & {
      room?: string;
  }): boolean;
  remove(id: string, room?: string): boolean;
  resetObject(id: string, room?: string): boolean;
  get focus(): {
      npc: NPC;
      rules: Interaction;
      distance: number;
  } | undefined;
  get nearby(): NPC | undefined;
  get speaking(): boolean;
  get dialogue(): {
      speaker: string;
      text: string;
      choices: {
          text: string;
          lines?: readonly import("./world.ts").Line[];
          emit?: `user:${string}`;
          data?: import("./index.ts").SaveValue;
          run?: (action: import("./index.ts").StoryAction) => void;
          set?: string;
          clear?: string;
          encounter?: string;
          shop?: string;
          reward?: Reward;
          add?: Readonly<Record<string, number>>;
          onSpare?: string;
          onDefeat?: string;
          onFreeze?: string;
          onPacify?: string;
          requires?: string;
          unless?: string;
          when?: import("./world.ts").Condition;
      }[];
      selected: number;
      voice?: number;
      portrait?: string;
      scene?: string;
      layout?: string;
      speed?: number;
  } | undefined;
  selectChoice(index: number): boolean;
  get encounter(): string | undefined;
  get shop(): string | undefined;
  closeShop(): boolean;
  allows(condition: Gate): boolean;
  record(change: Pick<Event, 'add' | 'set' | 'clear'>): void;
  value(name: string): number;
  has(flag: string): boolean;
  step(dt: number, held: ReadonlySet<string>, pressed: ReadonlySet<string>): void;
  tap(point: Point): boolean;
  interact(id: string): boolean;
  travel(id: string, spawn?: Point, facing?: Direction): boolean;
  resume(won: boolean, spared?: boolean, outcomes?: Omit<Verdict, 'spared'>): void;
  save(): WorldSave;
  restore(value: unknown): boolean;
}
```

</details>

#### `tiles`

当前房间的逻辑格子。只读查询无事件副作用。

#### `grid`

可在别处修改指定房间的格子。读档后需重新取引用。

#### `interactions`

调整手动交互对象的候选规则，供按键与提示共同查询。覆盖函数应保持纯净。

#### `bodies`

room 指正在查询的房间。以脚底为局部原点修改物件占地。返回 null 仅使其可穿过，不改变互动、接触与绘图。

#### `formation`

覆盖同伴位置和动作，索引和人数保持不变。绘图、感知和脚本读取同一结果。

#### `snapshots`

绑定当前场景中需要在中途读档时恢复的控制器、动画或插件状态。

#### `active`

当前场景是否已经派发入场事件且尚未释放。

#### `scene`

房间切换和读档时自动结束的本地作用域。

#### `interlocutor`

当前发起剧本的地图实例 ID。独立于台词上的发言人，也不受翻译影响。

#### `lineRevision`

对话游标每次切换时增加，可区分文案相同的连续台词。

#### `constructor`

从首个房间开始，预先校验标识、出口指向和出生位置。

- 参数 `rooms`　房间列表，运行期间请保持内容不变。
- 参数 `grant`　处理物品奖励的宿主回调，使用 Game 时自动接入钱包与背包。
- 参数 `followerCount`　跟随主角的队员人数，默认零人。

#### `activate`

发出一次入场事件。恢复存档时不会重放对话效果。

#### `room`

当前房间与实际生效的阻挡区域。

#### `navigation`

当前地形的寻路快照，与巡逻员共用。改格、开门、换房间或读档后请再次取值。

#### `hero`

主角的脚底坐标、朝向和动画时间。

#### `followers`

跟随队伍，索引零的角色距离主角最近。

#### `orderFollower`

指挥一名队员离开足迹、原地等候或自动归队。索引从零开始，不包括队长。跨房间时全员重新集合。

#### `followerPath`

预查一次独立行走的路线，包含地图障碍与实体 NPC。返回折线不含起点。

#### `followerStatus`

队员当前移动状态。编号不存在时返回 undefined。

#### `regroup`

用脚底所在位置和当前地形重新排队，保留队长与队员实例，不触发进出房间。

#### `trail`

当前保留的队伍移动轨迹，第一项是最近的足迹。

#### `npcs`

当前可见的交互对象，也参与移动碰撞。

#### `selectObjects`

遍历当前有效的 NPC、区域与物件。坐标取运行中角色，身份使用房间定义。

- 参数 `map`　只读投影。第二个参数在巡逻、增减无关物件时不变，同 ID 替换时改变。

#### `obstacle`

以主角脚底盒探测一点，返回首个阻挡来源。from 提供脱离已有重叠物件的位置。

#### `landing`

按给定次序找出目标房间首个适合落脚的点。省略列表只检查出生点。

按重新进入房间时的地形、标记、物件和巡逻起点探测，不切换场景或发送旅行事件。
结果是独立坐标。进入回调仍可拦截旅行、改换目的地或更新碰撞。
- 参数 `id`　目标房间的固定编号。
- 参数 `candidates`　有限个候选点，也可使用惰性生成器。
- **返回值**　第一个合法点。房间未知、世界已退出或没有空位时返回 undefined。

#### `agent`

按 NPC 的 ID 读取实时位置、朝向、路径索引和警觉状态。

#### `npcFacing`

给立绘、挂件和自绘图层使用的朝向。交谈结束后恢复原姿势，警戒仍按真实朝向判断。

#### `orderNpc`

给有 patrol 的角色安排一段路线、持续跟随、停步或恢复巡逻。npc:drive 仍可单步接管。

#### `npcStatus`

查询临时行动的进度。没有移动代理时返回 undefined，警觉状态另外读取 agent(id).state。

#### `registerPrefab`

注册额外的模板，注销后现有实例仍能使用，包含它的存档需要对应插件才能载入。

#### `entity`

查询某个房间的持久化实例描述，不暴露底层可变对象。

#### `place`

创建或替换可交互对象，默认在当前房间。传入其他 room 可安排异地后果。

#### `spawn`

仅投放到未占用的 ID，保留隐藏对象和已移除的原始对象。

#### `remove`

移除指定对象，离开房间和存档后仍然生效。

#### `resetObject`

清除实例覆盖，恢复原始地图中的对象或空位。

#### `focus`

当前手动交互的对象、最终规则和实际距离。

#### `nearby`

当前手动交互对象。默认选择 68 像素内最近的可见对象。

#### `speaking`

不读取台词或求值选项条件，判断是否在显示对白。进入遭遇或店铺时为 false。

#### `dialogue`

正在显示的台词和选项，未显示时返回 undefined。

#### `selectChoice`

直接移动分支光标。可供触摸和无障碍菜单使用，不执行确认。

#### `encounter`

外部战斗模块应处理的遭遇 ID，结束后调用 resume。

#### `shop`

打开的商店 ID，未打开时为空。

#### `closeShop`

关闭当前商店并继续对话。

#### `allows`

对话、地图和自定义界面公用的剧情条件检查。

#### `record`

向剧情写入标记与计数。适用于小游戏或自定义战斗的结算。

#### `value`

读取整数剧情变量，默认值为零。

#### `has`

查询对话或战斗获得的进度标记。

#### `step`

推进一次模拟。遭遇优先于对话，对话优先于移动。

- 参数 `dt`　本步的秒数。
- 参数 `held`　持续动作，方向移动，back 加速。
- 参数 `pressed`　新按下的动作，ok 交互或确认，方向选择分支。

#### `tap`

分派一次地图逻辑像素点击。返回 true 表示已消费，宿主不应再追加确认按键。

#### `interact`

由脚本主动与可见对象交互。距离和按键限制只作用于手动交互。

#### `travel`

在空闲时传送整支队伍。校验失败或有未结束事件时保留原场景。

- 参数 `id`　房间 ID，允许与当前房间相同。
- 参数 `spawn`　目标脚底坐标，省略时使用房间出生点。
- 参数 `facing`　入场朝向，默认使用目标房间的配置。

#### `resume`

结算当前遭遇，重复调用无效。

- 参数 `spared`　是否所有敌人都被饶恕。
- 参数 `won`　胜利后写入对应标记并继续对话，失败则直接回到探索。

#### `save`

生成独立存档快照。遭遇中保存时保留请求 ID，具体战斗状态由外部负责。

#### `restore`

校验快照并整体替换进度，动画从静止开始。

- 参数 `value`　save 的返回值或相应的 JSON 解析结果。
- **返回值**　恢复成功返回 true。无效数据返回 false，保留原进度。

## [src/engine/world/behaviour.ts](../src/engine/world/behaviour.ts)

<a id="engine-ObjectLife"></a>

### `ObjectLife`

来自 `project-ultra`

一次可见期间的对象。位置读取 npc，识别实体用 definition，行为与监听交由 scope 回收。

```ts
export interface ObjectLife {
  readonly world: World;
  readonly room: string;
  readonly id: string;
  readonly definition: Readonly<NPC>;
  readonly npc: Readonly<NPC>;
  readonly scope: GameScope;
}
```

## [src/engine/world/body.ts](../src/engine/world/body.ts)

<a id="engine-interactionPoint"></a>

### `interactionPoint`

来自 `project-ultra`

将交互点从物件局部坐标换算到当前房间。返回独立坐标，移动代理使用实时脚底。

```ts
export function interactionPoint(npc: Pick<NPC, 'x' | 'y' | 'useOffset'>): Point;
```

<a id="engine-npcContactRadius"></a>

### `npcContactRadius`

来自 `project-ultra`

物件的接触范围。显式半径优先，关闭计划接触时为零，和能否手动交谈无关。

```ts
export function npcContactRadius(npc: Pick<NPC, 'touch' | 'patrol'>, contact?: boolean): number;
```

<a id="engine-objectBody"></a>

### `objectBody`

来自 `project-ultra`

把局部碰撞矩形转换为世界坐标。输入不含扩张量，返回值为独立副本。

```ts
export function objectBody(npc: Pick<NPC, 'x' | 'y' | 'body'>): Rect;
```

## [src/engine/world/drive.ts](../src/engine/world/drive.ts)

<a id="engine-Velocity"></a>

### `Velocity`

来自 `project-ultra`

每秒像素。facing 省略时跟随运动方向。动画跑步标记独立于实际速度。

```ts
export interface Velocity {
  vx: number;
  vy: number;
  facing?: Direction;
  running?: boolean;
}
```

<a id="engine-Drive"></a>

### `Drive`

来自 `project-ultra`

每个移动子步只发一次。一个外层步的第二个子步起 pressed 为空。

```ts
export interface Drive extends WorldInput {
  motion: Velocity;
}
```

<a id="engine-Movement"></a>

### `Movement`

来自 `project-ultra`

本次碰撞之前的位置，以及碰撞后实际走过的位移。

```ts
export interface Movement {
  world: World;
  dt: number;
  from: Point;
  dx: number;
  dy: number;
}
```

<a id="engine-walking"></a>

### `walking`

来自 `project-ultra`

将原始四向控制换算成归一化速度。保持默认 128 像素/秒，奔跑时为 210。

```ts
export function walking(held: ReadonlySet<string>): Velocity;
```

## [src/engine/world/drops.ts](../src/engine/world/drops.ts)

<a id="engine-DropEntry"></a>

### `DropEntry`

来自 `project-ultra`

一项相对权重。未填 prefab 代表有效的空结果。

```ts
export interface DropEntry extends Gate {
  weight?: number;
  prefab?: string;
  data?: SaveValue;
}
```

<a id="engine-DropRequest"></a>

### `DropRequest`

来自 `project-ultra`

可在投放前改写候选表、中心与最大搜索半径。

```ts
export interface DropRequest {
  readonly game: Game;
  readonly room: string;
  readonly id: string;
  at: Point;
  radius: number;
  from?: Point;
  avoid?: Rect[];
  entries: DropEntry[];
}
```

<a id="engine-DropResult"></a>

### `DropResult`

来自 `project-ultra`

实际投放、空抽、未通过放置校验、取消、出错或忙碌。

```ts
export type DropResult = 'spawned' | 'empty' | 'blocked' | 'cancelled' | 'invalid' | 'busy';
```

<a id="engine-DropEvents"></a>

### `DropEvents`

来自 `project-ultra`

投放的可编辑请求与结算。以拟投放物的 id 为目标。

```ts
export interface DropEvents {
  'drop:before': DropRequest;
  'drop:result': {
      game: Game;
      id: string;
      room: string;
      result: DropResult;
      instance?: Entity;
  };
}
```

#### `'drop:before'`

按剧情条件过滤并抽样之前。取消不消耗随机数。

#### `'drop:result'`

报告抽取和放置结果。物件仍存在时附带实例描述。

## [src/engine/world/events.ts](../src/engine/world/events.ts)

<a id="engine-StoryFacts"></a>

### `StoryFacts`

来自 `project-ultra`

条件函数只根据本次计算的快照求值，恢复存档时同样可用。

```ts
export interface StoryFacts {
  has: (flag: string) => boolean;
  value: (variable: string) => number;
  read: (space: string, key: string) => SaveValue | undefined;
}
```

<a id="engine-StoryAction"></a>

### `StoryAction`

来自 `project-ultra`

已选取的剧情动作。自动台词、选择、战后结果和手动写入走同一条管线。

```ts
export interface StoryAction {
  world: World;
  event: Event;
  npc?: string;
  verdict?: Verdict;
}
```

<a id="engine-DialogueDecision"></a>

### `DialogueDecision`

来自 `project-ultra`

允许在交互前取消、在提交前改选分支。index 为可见下标。

```ts
export interface DialogueDecision {
  world: World;
  npc: string;
  line: Line;
  index: number;
  choice?: Choice;
}
```

<a id="engine-Travel"></a>

### `Travel`

来自 `project-ultra`

房间切换请求，执行前可改目的地、出生点和朝向。

```ts
export interface Travel {
  world: World;
  from: string;
  to: string;
  spawn?: Point;
  facing?: Direction;
}
```

<a id="engine-WorldInput"></a>

### `WorldInput`

来自 `project-ultra`

可拦截的探索输入及步长。

```ts
export interface WorldInput {
  world: World;
  dt: number;
  held: ReadonlySet<string>;
  pressed: ReadonlySet<string>;
}
```

<a id="engine-ObjectRequest"></a>

### `ObjectRequest`

来自 `project-ultra`

放置、移除或恢复地图对象。instance 在 put 时可被修改。

```ts
export interface ObjectRequest {
  world: World;
  room: string;
  id: string;
  action: 'put' | 'remove' | 'reset';
  instance?: Entity;
}
```

<a id="engine-RoomVisit"></a>

### `RoomVisit`

来自 `project-ultra`

插件可以在入场时绑定，也可以在运行期间接管已经存在的场景。

```ts
export interface RoomVisit {
  world: World;
  room: Room;
  from?: string;
  reason: 'start' | 'travel' | 'restore' | 'attach';
}
```

<a id="engine-WorldEvents"></a>

### `WorldEvents`

来自 `project-ultra`

地图、场景、剧情控制和追击的内置事件。

<details>
<summary>展开完整声明</summary>

```ts
export interface WorldEvents {
  'npc:drive': NpcDrive;
  'npc:motion': NpcMotion;
  'npc:order': NpcRequest;
  'npc:state': NpcChange;
  'tile:before': TileRequest;
  'tile:change': {
      world: World;
      board: TileBoard;
      changes: readonly TileChange[];
  };
  'tile:enter': TileCrossing;
  'tile:leave': TileCrossing;
  'world:tap': {
      world: World;
      point: Point;
  };
  'world:pick': WorldPick;
  'platform:jump': PlatformJump;
  'platform:contact': PlatformContact;
  'object:before': ObjectRequest;
  'object:change': ObjectRequest & {
      before?: NPC;
      after?: NPC;
  };
  'world:drive': Drive;
  'world:motion': Movement;
  'follower:order': FollowerRequest;
  'follower:state': FollowerChange;
  'follower:motion': FollowerMove;
  'world:pressure': Pressure;
  'sense:enter': Detection;
  'sense:stay': Detection;
  'sense:leave': Detection;
  'world:input': WorldInput;
  'world:step': WorldInput;
  'room:before': Travel;
  'room:leave': Travel;
  'room:enter': RoomVisit & {
      reason: 'start' | 'travel' | 'restore';
  };
  'npc:before': {
      world: World;
      npc: NPC;
      source: 'key' | 'contact' | 'script';
  };
  'npc:signal': {
      world: World;
      npc: NPC;
      signal: FieldSignal;
  };
  'npc:interact': {
      world: World;
      npc: NPC;
      source: 'key' | 'contact' | 'script';
  };
  'dialogue:line': {
      world: World;
      npc: string;
      line: Dialogue;
  };
  'dialogue:focus': {
      world: World;
      npc: string;
      index: number;
  };
  'dialogue:before': DialogueDecision;
  'dialogue:commit': DialogueDecision;
  'dialogue:end': {
      world: World;
      npc: string;
  };
  'script:before': StoryAction;
  'script:after': StoryAction;
  'shop:open': {
      world: World;
      id: string;
  };
  'shop:close': {
      world: World;
      id: string;
  };
  'scene:start': {
      world: World;
      id: string;
  };
  'scene:cue': {
      world: World;
      id: string;
      index: number;
      cue: string;
      at: number;
      sound?: string;
  };
  'scene:end': {
      world: World;
      id: string;
      skipped: boolean;
  };
}
```

</details>

#### `'npc:drive'`

逐个可见移动角色设定临时目标或暂停本步。

#### `'npc:motion'`

移动角色完成子步。可以检查抵达、受阻与接触。

#### `'npc:order'`

一段新路线或控制命令生效前，允许重写或取消。

#### `'npc:state'`

临时路线的接受、状态变化与到点通知。point 与 cue 对应刚刚抵达的点。

#### `'tile:before'`

整批改格前可重写 edits 或取消。目标为房间。

#### `'tile:change'`

格子、地形与巡逻路径已同步更新。目标为房间。

#### `'tile:enter'`

主角移动进入格子。目标为图层。

#### `'tile:leave'`

主角移动离开格子。目标为图层。

#### `'world:tap'`

空闲地图上的点击。point 为逻辑屏幕像素。取消后不再补发确认键。

#### `'world:pick'`

已算出点击的可见物体与地面坐标。可重定向 object 或取消后续响应。

#### `'platform:jump'`

可修改横版起跳力度或取消跳跃。

#### `'platform:contact'`

立足或离开平台、实体地形和边界。

#### `'object:before'`

放置、移除或还原对象之前。放置时可修改 instance，保留原目标。

#### `'object:change'`

地图对象变更已生效。before 和 after 给出变更前后的定义。

#### `'world:drive'`

直接订阅后，在地图碰撞前替换本子步的速度和朝向。取消则停留原地，巡逻仍进行。

#### `'world:motion'`

显式监听后，在每个移动子步采样队伍、实际位移和巡逻者。

#### `'follower:order'`

离队、停步或归队前改写或取消指令。

#### `'follower:state'`

接受新指令、受阻、重新起步、抵达或归队时通知。

#### `'follower:motion'`

正在独立行走的队员本子步的真实位移，含受阻与抵达。

#### `'world:pressure'`

显式订阅后，在主角向障碍施压、持续推压和停止时按轴通知。目标是障碍物 ID。

#### `'sense:enter'`

持续感知达到指定时长。scope 随本次相遇结束。

#### `'sense:stay'`

目标仍在感知范围内。派发间隔由观察规则指定。

#### `'sense:leave'`

观察者失去目标或目标实例更换。通知后释放本次相遇的作用域。

#### `'world:input'`

地图处理按键前。可替换按键集合和步长或跳过本步。

#### `'world:step'`

地图输入处理和场地刷新完成。

#### `'room:before'`

换房前。可改目的地、落脚点和朝向，或保留原场景。

#### `'room:leave'`

目的地已通过校验，旧房间的作用域尚未释放。

#### `'room:enter'`

初次入场、换房或读档后，当前房间已激活。

#### `'npc:before'`

按键、接触或脚本发起互动，尚未打开剧本。

#### `'npc:signal'`

巡逻对象发来状态变化或追逐信号。

#### `'npc:interact'`

互动已接受。首句和自动事件即将执行。

#### `'dialogue:line'`

当前可见台词和分支就绪。

#### `'dialogue:focus'`

对话光标换到了另一个可见选项。

#### `'dialogue:before'`

提交台词或分支之前。改 index 可选择其他可见选项。

#### `'dialogue:commit'`

当前选择已接受。剧情可能正在等待战斗或商店返回。

#### `'dialogue:end'`

本次剧本已结束。可以交给下一个对象继续发言。

#### `'script:before'`

剧情效果落地前，允许替换或撤销单个 event。

#### `'script:after'`

剧情动作、信号和自定函数已处理。

#### `'shop:open'`

剧本进入商店，等待购物结束。

#### `'shop:close'`

商店已关闭，即将显示后续剧情。

#### `'scene:start'`

播放器准备启动过场。可拦截本次演出。

#### `'scene:cue'`

时间轴走到轨道起点。可取消该提示音。重绘、定位和跳过不会补发。

#### `'scene:end'`

过场结束或跳过。可检查 skipped。

## [src/engine/world/gait.ts](../src/engine/world/gait.ts)

<a id="engine-restGait"></a>

### `restGait`

来自 `project-ultra`

重置本次连续移动的里程和秒数。传送、归队、停下或另起一段表演时使用。

```ts
export function restGait(actor: Actor): void;
```

<a id="engine-advanceGait"></a>

### `advanceGait`

来自 `project-ultra`

记录这一逻辑步的移动，距离是碰撞解算后沿路径实际通过的逻辑像素数。

- 参数 `actor`　要更新的角色。只改变运动时钟，不改变位置或朝向。
- 参数 `dt`　非负逻辑秒数。
- 参数 `distance`　实际走过的非负路程，0 表示停止。
- 参数 `running`　这一步是走还是跑。切换步态时保留两种累计里程。

```ts
export function advanceGait(actor: Actor, dt: number, distance: number, running?: boolean): void;
```

## [src/engine/world/ground.ts](../src/engine/world/ground.ts)

<a id="engine-GroundSearch"></a>

### `GroundSearch`

来自 `project-ultra`

掉落或出生位置的可选约束。只在指定 from 时计算地形连通性。

```ts
export interface GroundSearch {
  radius?: number;
  from?: Point;
  avoid?: readonly Rect[];
}
```

#### `radius`

允许离目标的最远距离。openGround 缺省为 0，Loot.drop 缺省为 48。

#### `from`

要求从这里能走到落点，考虑当前实体的足迹。搜索半径不限制路径长度。

#### `avoid`

只排除落点中心，不妨碍途经，矩形边界可以落脚。

<a id="engine-openGround"></a>

### `openGround`

来自 `project-ultra`

在给定半径内找到离目标最近、队伍脚底能站立的位置。找不到返回 undefined。

- 参数 `search`　最大偏移距离，或包括可达起点和落点禁区的参数。
- 参数 `npcs`　可选的实时物件列表，忽略可穿过的物件和触发区。

```ts
export function openGround(room: Room, point: Point, search?: number | GroundSearch, npcs?: readonly NPC[]): Point | undefined;
```

## [src/engine/world/itinerary.ts](../src/engine/world/itinerary.ts)

<a id="engine-NpcStop"></a>

### `NpcStop`

来自 `project-ultra`

单个落脚点。速度和跑姿用于前往这里的路段，朝向和停留秒数在抵达后生效。

```ts
export interface NpcStop extends Point {
  speed?: number;
  running?: boolean;
  facing?: Direction;
  wait?: number;
  cue?: string;
}
```

#### `cue`

供事件订阅读取的自定义标记。

<a id="engine-NpcFinish"></a>

### `NpcFinish`

来自 `project-ultra`

走完后留在原地、交回巡逻、回到第一点或原路折返。

```ts
export type NpcFinish = 'stay' | 'patrol' | 'loop' | 'bounce';
```

<a id="engine-NpcPlan"></a>

### `NpcPlan`

来自 `project-ultra`

contact 只控制本次计划是否触发接触。手动交谈、可见和碰撞各用原条件。

```ts
export type NpcPlan = {
    contact?: boolean;
    watch?: boolean;
} & ({
    mode: 'stay';
    facing?: Direction;
} | {
    mode: 'path';
    points: readonly NpcStop[];
    finish?: NpcFinish;
} | {
    mode: 'follow';
    target: string;
    offset?: Point;
    distance?: number;
    speed?: number;
    running?: boolean;
});
```

<a id="engine-NpcCommand"></a>

### `NpcCommand`

来自 `project-ultra`

pause 保留当前路段和等候时间。patrol 丢弃临时计划，交回原本的巡逻与追击。

```ts
export type NpcCommand = NpcPlan | {
    mode: 'pause';
} | {
    mode: 'resume';
} | {
    mode: 'patrol';
};
```

<a id="engine-NpcStatus"></a>

### `NpcStatus`

来自 `project-ultra`

无计划时是 patrol。暂停时以 paused 覆盖当前状态，随行目标不可见时是 missing。

```ts
export type NpcStatus = 'patrol' | 'paused' | 'moving' | 'waiting' | 'blocked' | 'arrived' | 'missing' | 'near' | 'holding';
```

<a id="engine-NpcJourney"></a>

### `NpcJourney`

来自 `project-ultra`

脚本接管期间的读档信息。index 从零开始，left 按地图模拟秒计时。

```ts
export interface NpcJourney {
  plan: NpcPlan;
  index: number;
  backwards: boolean;
  left: number;
  paused: boolean;
  status: Exclude<NpcStatus, 'patrol' | 'paused'>;
}
```

<a id="engine-NpcRequest"></a>

### `NpcRequest`

来自 `project-ultra`

指令生效前的独立副本。允许监听器重写 command 或取消。

```ts
export interface NpcRequest {
  world: World;
  id: string;
  command: NpcCommand;
}
```

<a id="engine-NpcChange"></a>

### `NpcChange`

来自 `project-ultra`

仅在接受指令、进度改变、到点和实际状态改变时发送。point 和 cue 描述刚到的路点。

```ts
export interface NpcChange {
  world: World;
  id: string;
  from: NpcStatus;
  status: NpcStatus;
  index?: number;
  command?: NpcCommand['mode'];
  point?: number;
  cue?: string;
}
```

#### `index`

目前活动的路点，完成并交还巡逻后为空。

#### `command`

收到的指令，行走中的自然变化不含此项。

## [src/engine/world/loot.ts](../src/engine/world/loot.ts)

<a id="engine-PickupResult"></a>

### `PickupResult`

来自 `project-ultra`

拾取是否成功。满栈、取消、无效请求及目标已改变都不发奖励。

```ts
export type PickupResult = 'taken' | 'full' | 'missing' | 'changed' | 'cancelled' | 'invalid' | 'busy';
```

<a id="engine-PickupRequest"></a>

### `PickupRequest`

来自 `project-ultra`

可替换奖励或改变道具、备用装备各自的单种堆叠上限。

```ts
export interface PickupRequest {
  readonly game: Game;
  readonly npc: Readonly<NPC>;
  reward: Reward;
  limit?: number;
}
```

<a id="engine-LootEvents"></a>

### `LootEvents`

来自 `project-ultra`

拾取过程的拦截和结果。按对象 ID 过滤。

```ts
export interface LootEvents extends DropEvents {
  'pickup:before': PickupRequest;
  'pickup:result': PickupRequest & {
      result: PickupResult;
  };
}
```

#### `'pickup:before'`

物件仍可见时调整奖励和上限，或取消本次领取。

#### `'pickup:result'`

领取结果。成功时库存与场景已经同时生效。

<a id="engine-Loot"></a>

### `Loot`

来自 `project-ultra`

游戏的掉落和拾取服务，由 game.loot 访问。

```ts
export class Loot {
  drop(id: string, at: Point, entries: readonly DropEntry[], search?: number | GroundSearch): DropResult;
  take(id: string, reward: Reward, limit?: number): PickupResult;
}
```

#### `drop`

由游戏随机流按条件和权重投放一个物件，寻找附近可行走的落点。

#### `take`

领取当前房间的一个可见物件。距离由交互系统或调用方决定。

## [src/engine/world/model.ts](../src/engine/world/model.ts)

<a id="engine-Rect"></a>

### `Rect`

来自 `project-ultra`

左上角坐标与宽高，边界算作区域内。

```ts
export interface Rect extends Point {
  w: number;
  h: number;
}
```

<a id="engine-Direction"></a>

### `Direction`

来自 `project-ultra`

角色朝向。

```ts
export type Direction = 'left' | 'up' | 'right' | 'down';
```

<a id="engine-Actor"></a>

### `Actor`

来自 `project-ultra`

walk 是连续行走秒数，静止时为 -1。

```ts
export interface Actor extends Point {
  dir: Direction;
  walk: number;
  walkPixels?: number;
  runPixels?: number;
  running?: boolean;
}
```

#### `walkPixels`

自上次停步起实际步行的逻辑像素。未提供时按秒播放动画。

#### `runPixels`

自上次停步起实际奔跑的逻辑像素。切换走跑不会重置。

#### `running`

由该角色当前所在的历史路段决定。

<a id="engine-Footprint"></a>

### `Footprint`

来自 `project-ultra`

行走历史中的一个拐点，朝向和速度随队伍逐一传递。

```ts
export interface Footprint extends Point {
  dir?: Direction;
  running?: boolean;
}
```

<a id="engine-FollowRules"></a>

### `FollowRules`

来自 `project-ultra`

队形配置。提供 delay 时按移动时间采样，否则使用固定距离。

```ts
export interface FollowRules {
  formation?: 'line' | 'stack';
  spacing?: number;
  delay?: number;
}
```

#### `formation`

出生时尝试在队长身后排队，空间不足时沿墙折返。

<a id="engine-Condition"></a>

### `Condition`

来自 `project-ultra`

剧情变量区间，包含两端，未设置的变量视为零。

```ts
export type Condition = {
    variable: string;
    min?: number;
    max?: number;
} | {
    flag: string;
} | {
    test: (facts: StoryFacts) => boolean;
} | {
    all: readonly Condition[];
} | {
    any: readonly Condition[];
} | {
    not: Condition;
};
```

<a id="engine-Gate"></a>

### `Gate`

来自 `project-ultra`

选项、剧本和地图共用的可见性条件，按与关系计算。

```ts
export interface Gate {
  requires?: string;
  unless?: string;
  when?: Condition;
}
```

<a id="engine-Verdict"></a>

### `Verdict`

来自 `project-ultra`

遭遇结局。混合队伍可以同时有冻结与安抚，spared 只在全体和平离场时成立。

```ts
export interface Verdict {
  spared: boolean;
  readonly members?: readonly Readonly<{
      id: string;
      index: number;
      outcome: Resolution;
  }>[];
  frozen?: boolean;
  pacified?: boolean;
}
```

#### `members`

按出场顺序列出有明确结局的实例。替补和召唤者沿用各自的 id，不含单纯退场的实例。

<a id="engine-Event"></a>

### `Event`

来自 `project-ultra`

台词和选项共用的事件，遭遇获胜或关闭商店后才提交。

```ts
export interface Event {
  emit?: `user:${string}`;
  data?: SaveValue;
  run?: (action: StoryAction) => void;
  set?: string;
  clear?: string;
  encounter?: string;
  shop?: string;
  reward?: Reward;
  add?: Readonly<Record<string, number>>;
  onSpare?: string;
  onDefeat?: string;
  onFreeze?: string;
  onPacify?: string;
}
```

#### `emit`

提交时触发的开放事件，data 只携带可序列化的参数。

#### `run`

TypeScript 剧本可直接编写同步动作。

<a id="engine-Choice"></a>

### `Choice`

来自 `project-ultra`

选项可插入子对话，结束后接回主线。

```ts
export interface Choice extends Event, Gate {
  text: string;
  lines?: readonly Line[];
}
```

<a id="engine-Presentation"></a>

### `Presentation`

来自 `project-ultra`

交给宿主渲染的头像键、语音与打字速度。

```ts
export interface Presentation {
  voice?: number;
  portrait?: string;
  scene?: string;
  layout?: string;
  speed?: number;
}
```

#### `scene`

台词前的可跳过演出，交给播放器主题解析。

#### `layout`

由宿主或插件解释的排版标识。不需要渲染器即可保存或继续对话。

<a id="engine-Line"></a>

### `Line`

来自 `project-ultra`

requires 需要已有标记，unless 跳过已有标记的台词。

```ts
export interface Line extends Event, Presentation, Gate {
  text: string;
  auto?: boolean;
  speaker?: string;
  choices?: readonly Choice[];
}
```

#### `auto`

自动执行无选项的事件或直接进入遭遇，text 可置空。

<a id="engine-Pursuit"></a>

### `Pursuit`

来自 `project-ultra`

发现、追击、搜索与脱离参数。时间为秒，速度为像素/秒。

```ts
export interface Pursuit {
  contact?: boolean;
  radius: number;
  fov?: number;
  alert?: number;
  speed?: number;
  acceleration?: number;
  memory?: number;
  grace?: number;
}
```

#### `contact`

没有设置 NPC.touch 时是否使用默认的 22 像素接触。关掉后可以只追随、按键交谈。

#### `radius`

警戒半径，墙体会遮挡视线。

#### `fov`

视野的总角度，以朝向为中心，默认 360。

#### `alert`

发现目标后的感叹号停顿，默认 0.36 秒。

#### `speed`

奔跑时的目标速度，默认 160。

#### `acceleration`

从巡逻速度起步的加速度，省略时立即全速。

#### `memory`

失去视线后去最后看见的位置寻找多久。

#### `grace`

退回地图后不再次发起追逐的时间。

<a id="engine-Patrol"></a>

### `Patrol`

来自 `project-ultra`

NPC 移动路线。首尾自动连接到出生点。仅配置 chase 时原地守望。

```ts
export interface Patrol {
  facing?: Direction;
  talk?: 'hero' | 'keep' | Direction;
  waypoints?: readonly Point[];
  speed?: number;
  pause?: number;
  chase?: Pursuit;
}
```

#### `talk`

交谈时角色的外观朝向。默认保持当前方向，不改变警戒视野和行程。

<a id="engine-Interaction"></a>

### `Interaction`

来自 `project-ultra`

手动交互规则。优先级高的对象优先，同级选最近；提示偏移从脚底起算，向右、向下为正。

```ts
export interface Interaction {
  reach?: number;
  priority?: number;
  enabled?: boolean;
  promptX?: number;
  promptY?: number;
}
```

#### `reach`

默认 68 像素。设为 0 时只接受脚底重合。

#### `enabled`

显式设为 true 时，没有台词的物件也可通过按键触发交互。

<a id="engine-NPC"></a>

### `NPC`

来自 `project-ultra`

交互对象。touch 为进入时自动触发的半径，passable 表示可穿过。

```ts
export interface NPC extends Point, Gate {
  id: string;
  prefab?: string;
  tags?: readonly string[];
  data?: SaveValue;
  name: string;
  lines: readonly Line[];
  hiddenBy?: string;
  zone?: Rect;
  patrol?: Patrol;
  interaction?: Interaction;
  useOffset?: Point;
  touch?: number;
  passable?: boolean;
  body?: Rect;
}
```

#### `prefab`

实例的模板、分类标签与自定义数据。动态对象通过 World.place 更新。

#### `zone`

仅在跨入矩形时执行的事件。此类对象不占据碰撞格，也不响应手动交互。

#### `useOffset`

相对脚底的交互中心。按键、接触和视线检测共享，不移动图像和实体占地。

#### `body`

相对脚底原点的实体占地。默认左上角 (-9,-6)，宽 18 高 12。触发区和可穿过物件不挡路。

<a id="engine-Exit"></a>

### `Exit`

来自 `project-ultra`

跨入触发区切换房间，可覆盖目标房间的默认出生点。

```ts
export interface Exit extends Rect, Gate {
  to: string;
  facing?: Direction;
  spawn?: Point;
}
```

<a id="engine-Room"></a>

### `Room`

来自 `project-ultra`

bounds 限制脚底中心，默认为 768 × 432。

```ts
export interface Room {
  tiles?: readonly import('../tiles/surface.ts').TilePlane[];
  id: string;
  facing?: Direction;
  follow?: FollowRules;
  spawn: Point;
  bounds?: Rect;
  solids?: readonly (Rect & Gate & {
      id?: string;
  })[];
  exits?: readonly Exit[];
  npcs?: readonly NPC[];
}
```

#### `tiles`

可修改、随存档持久化的逻辑格子层。

#### `solids`

条件为真时才阻挡移动和视线，可实现门、开关和穿梭机关。

<a id="engine-Dialogue"></a>

### `Dialogue`

来自 `project-ultra`

渲染层可读的当前台词，selected 为从零开始的选项序号。

```ts
export interface Dialogue extends Presentation {
  speaker: string;
  text: string;
  choices: readonly Choice[];
  selected: number;
}
```

## [src/engine/world/navigation.ts](../src/engine/world/navigation.ts)

<a id="engine-Navigation"></a>

### `Navigation`

来自 `project-ultra`

一份静态地形的任意角寻路。世界更换地形时更新 world.navigation，旧快照仍可单独查询。

```ts
export class Navigation {
  constructor(room: Pick<Room, 'bounds' | 'solids'>, body?: Rect);
  walkable(p: Point): boolean;
  clear(a: Point, b: Point): boolean;
  reachable(a: Point, b: Point): boolean;
  route(a: Point, b: Point): Point[];
}
```

#### `constructor`

- 参数 `room`　按照脚底中心限制的 bounds 和当前已启用的矩形 solids。不会自动加入移动角色。
- 参数 `body`　相对移动锚点的局部占地，默认和地图角色一样为 14 × 6。

#### `walkable`

脚底可站立。与障碍边界相切仍算可通行。

#### `clear`

两个端点和整段脚底轨迹均可通行时返回 true。

#### `reachable`

含绕行的可达性。反复查询同一地形时复用通道分组。

#### `route`

返回不含起点、包含目标的折线；原地返回一个点，任一点无效或被隔开时返回空数组。

## [src/engine/world/objects.ts](../src/engine/world/objects.ts)

签名中使用的本地类型

```ts
type Slot = {
    entry: ObjectChange;
    actor?: NPC;
};
type Layer = Map<string, Slot>;
```

<a id="engine-Entity"></a>

### `Entity`

来自 `project-ultra`

世界中一个可持久化的实例。房间内 id 唯一，可覆盖作者放置的同名对象。

```ts
export interface Entity extends Point {
  room: string;
  id: string;
  prefab: string;
  data?: SaveValue;
}
```

<a id="engine-ObjectChange"></a>

### `ObjectChange`

来自 `project-ultra`

创建或替换对象，或移除原地图上的对象。

```ts
export type ObjectChange = Entity | {
    room: string;
    id: string;
    removed: true;
};
```

<a id="engine-Prefab"></a>

### `Prefab`

来自 `project-ultra`

模板可直接给出 NPC 配置，或根据实例数据创建配置。工厂必须是同步纯函数。

```ts
export type Prefab = Omit<NPC, 'x' | 'y' | 'id' | 'prefab' | 'data'> | ((instance: Readonly<Entity>) => Omit<NPC, 'x' | 'y' | 'id' | 'prefab' | 'data'>);
```

<a id="engine-Prefabs"></a>

### `Prefabs`

来自 `project-ultra`

项目内稳定的模板键名表，文件中不保存回调函数。

```ts
export type Prefabs = Readonly<Record<string, Prefab>>;
```

## [src/engine/world/orders.ts](../src/engine/world/orders.ts)

<a id="engine-FollowerOrder"></a>

### `FollowerOrder`

来自 `project-ultra`

stay 留在原地，go 独自走向一点，return 追到此时的队形位置后接回足迹。

```ts
export type FollowerOrder = {
    mode: 'stay';
    facing?: Direction;
} | {
    mode: 'go';
    target: Point;
    speed?: number;
    facing?: Direction;
} | {
    mode: 'return';
    speed?: number;
};
```

<a id="engine-FollowerStatus"></a>

### `FollowerStatus`

来自 `project-ultra`

队员的跟随、等候、移动、到达、归队或受阻状态。受阻者保留目标等待通路。

```ts
export type FollowerStatus = 'trail' | 'holding' | 'moving' | 'arrived' | 'returning' | 'blocked';
```

<a id="engine-FollowerRequest"></a>

### `FollowerRequest`

来自 `project-ultra`

跟随者编号从 0 开始。监听器可替换 order 或取消本次指令。

```ts
export interface FollowerRequest {
  world: World;
  index: number;
  order: FollowerOrder;
}
```

<a id="engine-FollowerChange"></a>

### `FollowerChange`

来自 `project-ultra`

指令被接受或移动改变状态后的通知。actor 是这一刻的站位副本。

```ts
export interface FollowerChange extends FollowerRequest {
  from: FollowerStatus;
  status: FollowerStatus;
  actor: Readonly<Actor>;
}
```

<a id="engine-FollowerMove"></a>

### `FollowerMove`

来自 `project-ultra`

离队成员一次导航子步的位移和秒数，供脚步、动画或粒子读取。

```ts
export interface FollowerMove extends FollowerChange {
  dt: number;
  dx: number;
  dy: number;
}
```

<a id="engine-FollowerSave"></a>

### `FollowerSave`

来自 `project-ultra`

离队成员的房间快照。用队伍序号关联站位、行走目标与进度。

```ts
export interface FollowerSave {
  index: number;
  actor: Actor;
  order: FollowerOrder;
  status: Exclude<FollowerStatus, 'trail'>;
}
```

## [src/engine/world/pressure.ts](../src/engine/world/pressure.ts)

<a id="engine-Obstacle"></a>

### `Obstacle`

来自 `project-ultra`

物件用实例 ID。格子用图层名。静态地形用指定名或矩形坐标。边界用方向名。

```ts
export type Obstacle = {
    kind: 'edge';
    id: Direction;
    rect: Rect;
} | {
    kind: 'wall' | 'npc';
    id: string;
    rect: Rect;
} | {
    kind: 'tile';
    id: string;
    rect: Rect;
    cell: TileCell;
};
```

<a id="engine-Pressure"></a>

### `Pressure`

来自 `project-ultra`

主角从 at 沿 direction 试图走到 attempt，被 obstacle 阻挡。按轴独立计时，单位秒。

```ts
export interface Pressure {
  readonly world: World;
  readonly obstacle: Obstacle;
  readonly direction: Direction;
  readonly at: Point;
  readonly attempt: Point;
  readonly phase: 'begin' | 'hold' | 'end';
  readonly dt: number;
  readonly duration: number;
}
```

## [src/engine/world/pursuit.ts](../src/engine/world/pursuit.ts)

<a id="engine-Behaviour"></a>

### `Behaviour`

来自 `project-ultra`

当前动作。search 是失去视线后的搜索，return 是脱离追击后回到巡逻路线。

```ts
export type Behaviour = 'patrol' | 'alert' | 'chase' | 'search' | 'return';
```

<a id="engine-FieldSignal"></a>

### `FieldSignal`

来自 `project-ultra`

发给表现层的瞬时通知，重载存档不会重放。

```ts
export type FieldSignal = 'notice' | 'escape' | 'contact';
```

<a id="engine-SignalSink"></a>

### `SignalSink`

来自 `project-ultra`

接收警戒、脱离及接触通知，第二个参数是对应的地图 NPC 定义。

```ts
export type SignalSink = (signal: FieldSignal, npc: NPC) => void;
```

<a id="engine-AgentSave"></a>

### `AgentSave`

来自 `project-ultra`

可序列化的移动对象快照。路径缓存根据地形重建。

```ts
export interface AgentSave extends Actor {
  id: string;
  state: Behaviour;
  index: number;
  wait: number;
  grace: number;
  speed: number;
  lastSeen?: Point;
  touching: boolean;
  journey?: NpcJourney;
}
```

#### `journey`

仅在安排了临时路线时存在。切回原巡逻后清除。

## [src/engine/world/sensors.ts](../src/engine/world/sensors.ts)

<a id="engine-Subject"></a>

### `Subject`

来自 `project-ultra`

主角为 $hero，跟随者从 $ally1 开始，其余 id 取自 NPC。

```ts
export interface Subject extends Point {
  id: string;
  kind: 'hero' | 'ally' | 'npc';
  dir: Direction;
  npc?: NPC;
  definition?: Readonly<NPC>;
}
```

#### `definition`

房间中这份对象的静态定义，巡逻过程中保持稳定。

<a id="engine-SubjectFilter"></a>

### `SubjectFilter`

来自 `project-ultra`

使用 id 或函数按阵营、模板、存档状态等筛选对象。

```ts
export type SubjectFilter = string | ((subject: Subject, world: World) => boolean);
```

<a id="engine-Sensor"></a>

### `Sensor`

来自 `project-ultra`

视野、距离、遮挡与额外谓词同时满足时，该对象对被视作处于范围内。

```ts
export interface Sensor {
  id: string;
  from: SubjectFilter;
  to: SubjectFilter;
  radius: number;
  fov?: number;
  throughWalls?: boolean;
  when?: (pair: Observation) => boolean;
  delay?: number;
  identity?: (subject: Subject) => unknown;
  repeat?: number;
}
```

#### `delay`

连续满足条件多少移动模拟秒才确认发现。短暂经过不触发任何信号。

#### `identity`

同 ID 下用此值区分新旧目标。默认按对象定义，返回 subject.id 可跨替换延续观察。

#### `repeat`

处于范围内时定期报告，单位为秒。省略则只报告进出边沿。

<a id="engine-Observation"></a>

### `Observation`

来自 `project-ultra`

可见性变化时刻的两个角色、距离和持续时间。

```ts
export interface Observation {
  world: World;
  sensor: string;
  from: Subject;
  to: Subject;
  distance: number;
  duration: number;
}
```

<a id="engine-Detection"></a>

### `Detection`

来自 `project-ultra`

一次连续发现对方的期间。离开、换人或观察者被卸载后自动释放 scope。

```ts
export interface Detection extends Observation {
  scope: GameScope;
}
```

<a id="engine-sceneSubjects"></a>

### `sceneSubjects`

来自 `project-ultra`

取得本帧队伍和可见物件的脚底、朝向与稳定标识。世界的可见性决定哪些物件被采样。

```ts
export function sceneSubjects(world: World): Subject[];
```

<a id="engine-watch"></a>

### `watch`

来自 `project-ultra`

绑定到当前房间。离场时自动停止，传入插件作用域后卸载插件也会停止。

```ts
export function watch(world: World, sensor: Sensor, owner?: Lifetime): Cancel;
```

## [src/engine/world/sight.ts](../src/engine/world/sight.ts)

<a id="engine-Observer"></a>

### `Observer`

来自 `project-ultra`

巡逻角色的坐标、朝向与警觉状态。

```ts
export type Observer = Pick<AgentSave, 'x' | 'y' | 'dir' | 'state'>;
```

<a id="engine-canSee"></a>

### `canSee`

来自 `project-ultra`

目标在视野内且未被墙遮挡时返回 true。警觉后会环顾四周。

```ts
export function canSee(a: Observer, rule: Pursuit, target: Point, room: Room): boolean;
```

<a id="engine-sightArea"></a>

### `sightArea`

来自 `project-ultra`

为视野可视化生成按角度排列的多边形。碰撞检测仍使用 canSee 的精确线段。

向墙角两侧各补一条射线，狭长遮挡物不会因弧线离散化而消失。

```ts
export function sightArea(a: Observer, rule: Pursuit, room: Room): Point[];
```

## [src/engine/world/snapshots.ts](../src/engine/world/snapshots.ts)

<a id="engine-SceneSnapshot"></a>

### `SceneSnapshot`

来自 `project-ultra`

纯同步的局部状态读写。restore 应先完整检查格式与版本，再一次性提交，无效时返回 false。

```ts
export interface SceneSnapshot {
  save: () => SaveValue;
  restore: (data: SaveValue) => boolean | void;
}
```

<a id="engine-SceneData"></a>

### `SceneData`

来自 `project-ultra`

当前房间内的模块名到快照。未安装模块的已读数据也能在同一场景中原样保留。

```ts
export type SceneData = Record<string, SaveValue>;
```

<a id="engine-SceneSnapshots"></a>

### `SceneSnapshots`

来自 `project-ultra`

房间的状态注册表。退出后旧注册表不再接受绑定。

```ts
export class SceneSnapshots {
  waiting(id: string): boolean;
  bind(id: string, adapter: SceneSnapshot, owner?: Lifetime): Cancel;
  forget(id: string): boolean;
}
```

#### `waiting`

判断读档时有没有暂未被认领的数据，便于恢复动态装上的行为。

#### `bind`

把一项运行状态绑定到房间，读档后同名组件第一次安装时恢复。释放时连同快照绑定一起撤下。

已卸载插件不执行代码。读入组件失败会留下诊断与原始数据，模块可显式选择重新初始化。

#### `forget`

丢弃尚未绑定的旧数据。适用于作者确认过的不兼容版本。

## [src/engine/world/steering.ts](../src/engine/world/steering.ts)

<a id="engine-NpcOrder"></a>

### `NpcOrder`

来自 `project-ultra`

仅对此子步生效的行动。不给 goal 表示原地待命。速度按世界像素每秒计算。

```ts
export interface NpcOrder {
  goal?: Point;
  speed?: number;
  facing?: Direction;
  running?: boolean;
  contact?: boolean;
}
```

#### `contact`

设为 false 可暂时忽略接触触发，例如一个正在退场的角色。

<a id="engine-NpcDrive"></a>

### `NpcDrive`

来自 `project-ultra`

未指定 order 时保留当前巡逻或追击。取消则本步暂停移动和接触。

```ts
export interface NpcDrive {
  world: World;
  npc: Readonly<NPC>;
  actor: Readonly<AgentSave>;
  dt: number;
  order?: NpcOrder;
}
```

<a id="engine-NpcOutcome"></a>

### `NpcOutcome`

来自 `project-ultra`

一次目标执行的结果。default 表示仍由原本的巡逻与追逐逻辑决定。

```ts
export type NpcOutcome = 'default' | 'paused' | 'holding' | 'moving' | 'arrived' | 'blocked';
```

<a id="engine-NpcMotion"></a>

### `NpcMotion`

来自 `project-ultra`

NPC 本步真实位移、目标处理状态和是否触发了接触。

```ts
export interface NpcMotion extends NpcDrive {
  from: Point;
  dx: number;
  dy: number;
  result: NpcOutcome;
  contact: boolean;
}
```

## [src/kit/areas.ts](../src/kit/areas.ts)

<a id="kit-castBody"></a>

### `castBody`

来自 `project-ultra/kit`

768 × 432 平面地图下预留头顶、手臂和脚底阴影。

```ts
export function castBody({ x, y, scale }: Point & {
    scale?: number;
}): Rect;
```

<a id="kit-castAreas"></a>

### `castAreas`

来自 `project-ultra/kit`

对话时需要避让的队伍和交谈对象。投影函数按脚底坐标返回屏幕矩形。

投影返回 undefined 时忽略屏幕外的对象。隐藏物件和区域触发器没有图形。

```ts
export function castAreas(world: World, project?: (at: Point) => Rect | undefined): Rect[];
```

<a id="kit-castFocus"></a>

### `castFocus`

来自 `project-ultra/kit`

先保留交谈对象的脸，再保留队长的脸。区域触发器不占用人物空间。

```ts
export function castFocus(world: World, project?: (at: Point) => (Point & {
    scale?: number;
}) | undefined): Rect[];
```

## [src/kit/art/island.ts](../src/kit/art/island.ts)

<a id="kit-island"></a>

### `island`

来自 `project-ultra/kit`

绘制可步行的海岛庭院，静态图层置于灯塔前、角色后。

- 参数 `p`　使用 384 × 216 网格的像素绘图器。

```ts
export function island(p: Pixel): void;
```

## [src/kit/art/pixel.ts](../src/kit/art/pixel.ts)

签名中使用的本地类型

```ts
type Vertex = [number, number];
```

<a id="kit-random"></a>

### `random`

来自 `project-ultra/kit`

创建独立的确定性随机序列，避免每帧重绘时纹理抖动。

```ts
export function random(seed: number): () => number;
```

<a id="kit-Pixel"></a>

### `Pixel`

来自 `project-ultra/kit`

在 384 × 216 的网格中绘制背景，每格对应两个逻辑像素。

```ts
export class Pixel extends Pen<CanvasRenderingContext2D> {
  glow(x: number, y: number, r: number, color: string, alpha: number): void;
}
```

#### `glow`

绘制柔光，传入六位十六进制色值。

<a id="kit-layer"></a>

### `layer`

来自 `project-ultra/kit`

预绘静态层，运行时只合成缓存与动画。

```ts
export function layer(draw: (p: Pixel) => void, width?: number, height?: number): HTMLCanvasElement;
```

<a id="kit-facet"></a>

### `facet`

来自 `project-ultra/kit`

用扫描线填充整数像素多边形，顶点按边界顺序给出，末点自动连回起点。

```ts
export function facet(p: Pick<Pixel, 'rect'>, color: string, ...v: Vertex[]): void;
```

## [src/kit/art/sky.ts](../src/kit/art/sky.ts)

<a id="kit-sky"></a>

### `sky`

来自 `project-ultra/kit`

生成星空、月亮、云海与远处岛屿。

```ts
export function sky(p: Pixel): void;
```

<a id="kit-twinkle"></a>

### `twinkle`

来自 `project-ultra/kit`

叠加闪烁星点和偶尔掠过的流星。

```ts
export function twinkle(p: Pixel, t: number): void;
```

## [src/kit/art/tower.ts](../src/kit/art/tower.ts)

<a id="kit-tower"></a>

### `tower`

来自 `project-ultra/kit`

绘制塔楼与附属小屋。

- 参数 `x`　塔楼中心位置。
- 参数 `y`　塔楼地基高度。

```ts
export function tower(p: Pixel, x: number, y: number): void;
```

<a id="kit-light"></a>

### `light`

来自 `project-ultra/kit`

绘制灯塔的方向光和脉冲高光。

```ts
export function light(p: Pixel, x: number, y: number, time: number, power?: number): void;
```

## [src/kit/cast.ts](../src/kit/cast.ts)

<a id="kit-Prop"></a>

### `Prop`

来自 `project-ultra/kit`

额外的遮挡层。y 为物件接触地面的纵坐标。

```ts
export type Prop = {
    id?: string;
    plane?: number;
    x?: number;
    y: number;
    alpha?: number;
    draw: (c?: Ink) => void;
};
```

<a id="kit-CastItem"></a>

### `CastItem`

来自 `project-ultra/kit`

一次场景采样得到的可重绘对象。x 和 foot 是原锚点，y 是经过深度规则修正后的排序位置。

```ts
export interface CastItem {
  who: DepthContext;
  effects?: FieldEffects;
  x: number;
  foot: number;
  y: number;
  plane: number;
  alpha: number;
  draw: (c: Ink) => void;
}
```

<a id="kit-Cast"></a>

### `Cast`

来自 `project-ultra/kit`

混合图层的可选绘图回调。

```ts
export interface Cast {
  objects?: (c: Ink, npc: NPC, world: World, time: number) => void;
  mark?: (c: Ink, npc: NPC, world: World, time: number) => void;
  props?: (c: Ink, world: World, cast: Prop[]) => void;
  walker?: typeof drawWalker;
}
```

#### `mark`

贴图替换后继续显示的交互、警觉或其他状态标记，仍遵守遮挡顺序。

<a id="kit-collectCast"></a>

### `collectCast`

来自 `project-ultra/kit`

按遮挡顺序绘制角色。隐藏的 NPC 和触发区不会参与排序。

```ts
export function collectCast(canvas: Ink, game: Game, time: number, { props, mark, objects, walker }?: Cast, camera?: Projection): CastItem[];
```

<a id="kit-paintCastItem"></a>

### `paintCastItem`

来自 `project-ultra/kit`

在原始地图坐标系中绘制已采样的一件物件。

```ts
export function paintCastItem(c: Ink, entry: CastItem): void;
```

<a id="kit-drawCast"></a>

### `drawCast`

来自 `project-ultra/kit`

按脚底顺序画出队伍、物件和 NPC，与投影视图共用装扮和扩展钩子。

```ts
export function drawCast(c: Ink, game: Game, time: number, options?: Cast): void;
```

## [src/kit/field/cards.ts](../src/kit/field/cards.ts)

<a id="kit-FieldAppearance"></a>

### `FieldAppearance`

来自 `project-ultra/kit`

物件可以贴到地上、竖立、画在前景或暂时隐藏。bounds 以物件脚底为原点。

```ts
export interface FieldAppearance {
  parallax?: Parallax;
  kind?: 'ground' | 'actor' | 'front' | 'hidden';
  panel?: PanelPose;
  upright?: boolean;
  bounds?: Rect;
  lift?: number;
  scale?: number;
  flip?: boolean;
  id?: string;
}
```

#### `parallax`

提供视差参数时仅绘制屏幕图层，跳过空间遮挡和拾取。

#### `panel`

指定后按物件锚点立起贴图，沿几何面逐像素处理遮挡。

#### `upright`

按经过锚点的立面计算角色与地形之间的深度。

#### `id`

省略时以 npc 或 walker 标识作为拾取 ID。

<a id="kit-FieldCard"></a>

### `FieldCard`

来自 `project-ultra/kit`

投影后的角色或道具。保留锚点、屏幕位置、排序深度以及拾取编号。

```ts
export interface FieldCard {
  item: CastItem;
  id?: string;
  bounds: Rect;
  point: Point3;
  screen: Projected;
  order: Point3;
  depth: number;
  appearance: FieldAppearance;
  front: boolean;
}
```

<a id="kit-fieldCards"></a>

### `fieldCards`

来自 `project-ultra/kit`

生成地表顺序与竖立对象队列。视角转动时按镜头深度重排，完全俯视时保留足底顺序。

```ts
export function fieldCards(camera: Projection, cast: readonly CastItem[], appearance?: (item: CastItem, camera: Projection) => FieldAppearance | undefined): {
    terrain: CastItem[];
    cards: FieldCard[];
    panels: FieldPanel[];
    layers: ParallaxItem[];
};
```

## [src/kit/field/contour.ts](../src/kit/field/contour.ts)

<a id="kit-TileEdge"></a>

### `TileEdge`

来自 `project-ultra/kit`

格坐标沿边界而非格心计数。南北边朝右增长，东西边朝下增长。

```ts
export interface TileEdge {
  x: number;
  y: number;
  side: 'north' | 'south' | 'west' | 'east';
  span: number;
}
```

<a id="kit-TileContour"></a>

### `TileContour`

来自 `project-ultra/kit`

隐藏区按行生成矩形，暴露的侧边按朝向与连续区间合并。

```ts
export interface TileContour {
  holes: Rect[];
  edges: TileEdge[];
}
```

<a id="kit-tileContour"></a>

### `tileContour`

来自 `project-ultra/kit`

在一份采样上构造地面掩码和四向外壁。内洞也有向洞内的壁。

- 参数 `columns`　横向格数
- 参数 `rows`　纵向格数
- 参数 `open`　返回 true 的格子镂空。不会在边界外调用，每格只读一次。

```ts
export function tileContour(columns: number, rows: number, open: (x: number, y: number) => boolean): TileContour;
```

## [src/kit/field/facing.ts](../src/kit/field/facing.ts)

<a id="kit-screenFacing"></a>

### `screenFacing`

来自 `project-ultra/kit`

把世界中的四向朝向投到屏幕，不改变碰撞、AI 视野和按键判断。

```ts
export function screenFacing(camera: Projection, actor: Readonly<Actor>): Direction;
```

<a id="kit-inFront"></a>

### `inFront`

来自 `project-ultra/kit`

视觉重叠随屏幕缩放与转向而变。只处理脚底更靠近相机的遮挡物。

```ts
export function inFront(camera: Projection, hero: Point, other: Point, height?: number): boolean;
```

## [src/kit/field/field.ts](../src/kit/field/field.ts)

<a id="kit-FieldPaint"></a>

### `FieldPaint`

来自 `project-ultra/kit`

地面按地图坐标绘制。立体场景可使用同一张地面纹理铺台阶或竖起墙面。

```ts
export interface FieldPaint {
  terrain: (c: Ink) => void;
  build?: (stage: PixelStage, floor: PixelTexture) => void;
  background?: number;
  terrainKey?: string | number;
  cacheGroundFrames?: boolean;
  stampKey?: StampKey;
  buildKey?: string | number;
  cast?: Cast;
  appearance?: (item: CastItem, camera: Projection) => FieldAppearance | undefined;
}
```

#### `background`

缺省时保留背景画笔已绘制的天空。

#### `terrainKey`

地表画笔的内容版本。未提供时或贴地物件缺少内容版本时逐帧绘制。

#### `cacheGroundFrames`

为反复出现的贴地动画帧保留至多 2 MiB 的基准与差异。需要稳定的 terrainKey 和 stampKey，build 应只读地面像素。

#### `stampKey`

可选的纯画笔缓存键。相同键与画幅须产生相同像素。LocalStamp 仅需局部像素相同，位置在画框内换算。返回 undefined 每次重画。

#### `buildKey`

build 的内容版本。与 terrainKey 同时提供才会缓存投影，镜头和背景色变化自动失效。

<a id="kit-ProjectedField"></a>

### `ProjectedField`

来自 `project-ultra/kit`

复用画布、深度和动态演员图集。一次 draw、随后任意次 pick 均对应同一镜头快照。

```ts
export class ProjectedField {
  readonly stage: PixelStage;
  constructor(width?: number, height?: number, pixel?: number);
  pick(x: number, y: number): PixelHit | undefined;
  visibleBounds(id: string): {
      x: number;
      y: number;
      w: number;
      h: number;
  } | undefined;
  draw(c: Ink, game: Game, time: number, camera: Projection, paint: FieldPaint): void;
}
```

#### `pick`

按逻辑屏幕坐标拾取。未完成第一帧或绘制出错时不返回过期目标。

#### `visibleBounds`

最近一次成功绘制的拾取范围，供屏幕标注与交互提示避让。

#### `draw`

将底图和地面物件一次投影，在三维几何体之间绘制角色，最后提交到目标画布。

## [src/kit/field/panels.ts](../src/kit/field/panels.ts)

<a id="kit-PanelPose"></a>

### `PanelPose`

来自 `project-ultra/kit`

转角使用弧度。原点默认在物件脚底，支点偏移以世界像素表示。

```ts
export interface PanelPose {
  pitch: number;
  yaw?: number;
  dx?: number;
  dy?: number;
}
```

<a id="kit-FieldPanel"></a>

### `FieldPanel`

来自 `project-ultra/kit`

围绕锚点立起的贴图。包含取图范围、绘制深度和可拾取的几何面。

```ts
export interface FieldPanel {
  bounds: Rect;
  depth: number;
  item: CastItem;
  id?: string;
  face: Surface;
}
```

<a id="kit-foldPanel"></a>

### `foldPanel`

来自 `project-ultra/kit`

先绕横轴立起，再绕竖轴旋转。正俯仰角让图案顶部离开地面。

```ts
export function foldPanel(at: Point3, rect: Rect, { pitch, yaw, dx, dy }: PanelPose, scale?: number, flip?: boolean): Surface;
```

## [src/kit/field/parallax.ts](../src/kit/field/parallax.ts)

<a id="kit-Parallax"></a>

### `Parallax`

来自 `project-ultra/kit`

以未移动的地图为零点。默认跟随量为零，视差层停在屏幕原位。

```ts
export interface Parallax {
  factor?: Partial<Point>;
  velocity?: Partial<Point>;
  repeat?: Partial<Point>;
  turn?: number;
  tilt?: number;
  front?: boolean;
}
```

#### `factor`

相机移动 1 像素时，画面向相反方向移动多少像素。负值允许反向。

#### `velocity`

每秒自动平移的逻辑像素。

#### `repeat`

每轴循环的画幅尺寸，0 表示不循环。水平围绕物件居中，竖直向上从脚底量起。

#### `turn`

转一周时向左滚动的像素数。

#### `tilt`

仰角增加 90 度时向下移动的像素数。

#### `front`

绘制在场景之前。画面视差层始终不遮挡世界拾取。

<a id="kit-ParallaxItem"></a>

### `ParallaxItem`

来自 `project-ultra/kit`

应用独立视差的场景笔画、滚动参数和可选裁切范围。

```ts
export interface ParallaxItem {
  item: CastItem;
  layer: Parallax;
  bounds?: Rect;
}
```

<a id="kit-parallaxOffset"></a>

### `parallaxOffset`

来自 `project-ultra/kit`

时间以秒计。合并相机、方向与自主漂移后再对齐像素，来回切换镜头不会累积位移。

```ts
export function parallaxOffset(p: CameraPose, t: number, layer: Parallax): {
    x: number;
    y: number;
};
```

## [src/kit/field/stamp.ts](../src/kit/field/stamp.ts)

<a id="kit-InkVersion"></a>

### `InkVersion`

来自 `project-ultra/kit`

像素内容的稳定标识。帧或配色改变时需换用新的字符串或有限数值。

```ts
export type InkVersion = string | number;
```

<a id="kit-LocalStamp"></a>

### `LocalStamp`

来自 `project-ultra/kit`

纯局部笔画的内容标识与绘制原点。框和原点同步平移时可以复用，不跟随世界坐标变化。

```ts
export interface LocalStamp {
  local: InkVersion;
  x: number;
  y: number;
}
```

<a id="kit-StampKey"></a>

### `StampKey`

来自 `project-ultra/kit`

按绘制对象选用世界或局部缓存键。返回 undefined 表示本次不复用。

```ts
export type StampKey = (item: CastItem) => InkVersion | LocalStamp | undefined;
```

## [src/kit/fixtures.ts](../src/kit/fixtures.ts)

<a id="kit-fixtureIcons"></a>

### `fixtureIcons`

来自 `project-ultra/kit`

内置的原创地图物件图案。任一图案都能配合自定义交互使用。

```ts
export const fixtureIcons: readonly [
    "lamp",
    "chest",
    "coin",
    "tea",
    "heart",
    "notice",
    "lever",
    "fence",
    "flower",
    "lantern",
    "well",
    "bowl",
    "frog",
    "arch"
];
```

<a id="kit-FixtureIcon"></a>

### `FixtureIcon`

来自 `project-ultra/kit`

内置画笔名称。可搭配任意 NPC、装饰层或自定义碰撞。

```ts
export type FixtureIcon = (typeof fixtureIcons)[number];
```

<a id="kit-FixturePose"></a>

### `FixturePose`

来自 `project-ultra/kit`

active 是当前状态，changed 是距离上次切换的秒数。略去 changed 直接显示稳定姿势。

```ts
export interface FixturePose {
  active?: boolean;
  changed?: number;
}
```

<a id="kit-drawFixture"></a>

### `drawFixture`

来自 `project-ultra/kit`

在指定的脚底位置画一帧物件，时间相同则像素相同。

- 参数 `time`　当前动画时间，单位为秒。空闲动作和状态切换各自计时。

```ts
export function drawFixture(c: Ink, icon: FixtureIcon, x: number, y: number, time: number, pose?: FixturePose): void;
```

## [src/kit/garden/draw.ts](../src/kit/garden/draw.ts)

<a id="kit-GardenPaint"></a>

### `GardenPaint`

来自 `project-ultra/kit`

上、右、下、左四条外缘的位权为 1、2、4、8。variant 选择八种稳定纹理之一。

```ts
export interface GardenPaint {
  edges?: number;
  variant?: number;
  time?: number;
}
```

<a id="kit-drawGardenTile"></a>

### `drawGardenTile`

来自 `project-ultra/kit`

绘制一个 24 × 24 的地面格，x 与 y 为左上角。切换碰撞属性不改变外形。

```ts
export function drawGardenTile(c: Ink, id: GardenTile, x: number, y: number, style?: GardenPaint): void;
```

<a id="kit-GardenReader"></a>

### `GardenReader`

来自 `project-ultra/kit`

根据格号返回图案。空格只透过周围地灯的微光，便于叠在作者自己的远景上。

```ts
export type GardenReader = (col: number, row: number) => GardenTile | undefined;
```

<a id="kit-drawGarden"></a>

### `drawGarden`

来自 `project-ultra/kit`

只画相机能看到的格子。支持负坐标、相邻图案自动衔接和水面逐帧变化。

- 参数 `read`　纯读函数。向外至多四格用于相邻接缝和屏外灯光。
- 参数 `time`　逻辑秒。传相同时间可冻结动画。
- 参数 `visible`　可选的格面筛选。跳过被遮挡的格面和水纹，仍参与相邻接缝与跨格照明。

```ts
export function drawGarden(c: Ink, read: GardenReader, time: number, camera?: Point, visible?: (tile: GardenTile, col: number, row: number) => boolean): void;
```

## [src/kit/garden/palette.ts](../src/kit/garden/palette.ts)

<a id="kit-gardenTiles"></a>

### `gardenTiles`

来自 `project-ultra/kit`

按编号列出的地面画笔。追加画笔不会改变旧图的编号。

```ts
export const gardenTiles: readonly [
    "slate",
    "marble",
    "grass",
    "bloom",
    "wood",
    "brass",
    "glass",
    "star",
    "pool",
    "deep",
    "wall",
    "hedge",
    "rail",
    "petals",
    "switch",
    "light"
];
```

<a id="kit-GardenTile"></a>

### `GardenTile`

来自 `project-ultra/kit`

月池画笔的稳定名称。阻挡状态由 gardenId 的第二个参数单独设置。

```ts
export type GardenTile = (typeof gardenTiles)[number];
```

<a id="kit-gardenSize"></a>

### `gardenSize`

来自 `project-ultra/kit`

图块宽高均为 24 逻辑像素，每个美术像素占 2 × 2。

```ts
export const gardenSize = 24;
```

<a id="kit-gardenId"></a>

### `gardenId`

来自 `project-ultra/kit`

用原生 GID 表示图案与阻挡属性。0 保留给空格。

```ts
export function gardenId(tile: GardenTile, solid?: boolean): number;
```

<a id="kit-gardenKind"></a>

### `gardenKind`

来自 `project-ultra/kit`

取回原始图案。高 4 位按 Tiled 规则忽略，空格或其他编号返回 undefined。

```ts
export function gardenKind(value: number): GardenTile | undefined;
```

<a id="kit-gardenSolids"></a>

### `gardenSolids`

来自 `project-ultra/kit`

适用于 TilePlane.solid 的图块编号表。

```ts
export const gardenSolids: readonly number[];
```

## [src/kit/index.ts](../src/kit/index.ts)

<a id="kit-drawHarbor"></a>

### `drawHarbor`

来自 `project-ultra/kit`

768 × 432 星夜码头背景，适合脚底 y 在 278 至 380 之间的场景。

```ts
export function drawHarbor(c: Ink, t: number, brightness?: number): void;
```

<a id="kit-createTheme"></a>

### `createTheme`

来自 `project-ultra/kit`

可局部替换的主题。前三名角色有各自造型，更多成员使用旅人配色，NPC 头像键为 guide。

```ts
export function createTheme(overrides?: Partial<Theme>): Theme;
```

## [src/kit/moth.ts](../src/kit/moth.ts)

签名中使用的本地类型

```ts
type Ctx = CanvasRenderingContext2D;
```

<a id="kit-drawEnemy"></a>

### `drawEnemy`

来自 `project-ultra/kit`

示例敌人绘制钩子，坐标为中心。

```ts
export function drawEnemy(c: Ctx, i: number, x: number, y: number, time: number, mercy: number, hurt?: boolean, tired?: boolean): void;
```

## [src/kit/party.ts](../src/kit/party.ts)

签名中使用的本地类型

```ts
type Palette = Readonly<Record<string, string>>;
```

<a id="kit-envoyInks"></a>

### `envoyInks`

来自 `project-ultra/kit`

对应三套风帽的状态栏、战斗与换装界面主色。

```ts
export const envoyInks: readonly [
    "#ffab79",
    "#beadff",
    "#67e4ef"
];
```

<a id="kit-drawParty"></a>

### `drawParty`

来自 `project-ultra/kit`

绘制一名朝右的队员。造型、武器和动作由独立像素图层组成。

- 参数 `c`　游戏画布上下文，可先缩放和镜像以适应地图与头像框。
- 参数 `i`　队员序号，0 为骑士，1 为拳手，2 为魔女。
- 参数 `x`　脚底中心横坐标。
- 参数 `y`　脚底中心纵坐标。
- 参数 `time`　动画时钟，单位为秒。
- 参数 `pose`　待机、防御、受击、进攻、倒下或行走。
- 参数 `action`　当前行动的离散武器帧。缺省值用于静态预览。

```ts
export function drawParty(c: CanvasRenderingContext2D, i: number, x: number, y: number, time: number, pose: Pose, action?: ActionPose): void;
```

## [src/kit/prompt.ts](../src/kit/prompt.ts)

<a id="kit-PromptLayout"></a>

### `PromptLayout`

来自 `project-ultra/kit`

一次排版的输出。x 和 y 是外框左上角，字号与显示文本已经适配可用宽度。

```ts
export interface PromptLayout extends Rect {
  npc: NPC;
  rules: Interaction;
  text: string;
  key: string;
  font: string;
  keyFont: string;
  keyWidth: number;
}
```

<a id="kit-PromptOptions"></a>

### `PromptOptions`

来自 `project-ultra/kit`

显示键、名称与字体可以在每次渲染时传入。传空 key 隐藏按键，传 draw 整体替换画面。

```ts
export interface PromptOptions {
  project?: (at: Point) => (Point & {
      scale?: number;
  }) | undefined;
  visible?: (npc: NPC) => Rect | undefined;
  fit?: 'frame' | 'clip' | 'visible';
  costume?: (npc: NPC) => Costume;
  key?: string;
  name?: string;
  size?: number;
  font?: string;
  maxWidth?: number;
  avoid?: readonly Rect[];
  draw?: (c: Ink, layout: PromptLayout, game: Game) => void;
}
```

#### `project`

把人物脚底转换成屏幕锚点。返回空值可隐藏镜头外的提示。

#### `visible`

目标在屏幕上实际露出的区域。默认与图集包围盒合并，手写形状或投影物件也能留出空间。

#### `fit`

frame 预留整个图集画格，clip 按动作的可见范围，visible 优先采用屏幕实际所见，缺失时回退到 clip。

#### `costume`

提供当前造型请求。可用 npcCostume 追加开关、姿势与动作别名。

#### `avoid`

额外的避让区，例如事件贴纸或地图边上的目标栏。

<a id="kit-placePrompt"></a>

### `placePrompt`

来自 `project-ultra/kit`

返回 768 × 432 地图上的可用位置。显式提示偏移优先，未指定时按重叠代价选位。

```ts
export function placePrompt(at: Point & {
    scale?: number;
}, rules: Interaction, width: number, height: number, party: readonly Point[], occupied?: readonly Rect[], subject?: Rect): Rect;
```

<a id="kit-layoutPrompt"></a>

### `layoutPrompt`

来自 `project-ultra/kit`

返回当前焦点的排版，不提交交互或推进时间。没有焦点、对话中及商店内返回 undefined。

```ts
export function layoutPrompt(c: Ink, g: Game, options?: PromptOptions): PromptLayout | undefined;
```

<a id="kit-drawPrompt"></a>

### `drawPrompt`

来自 `project-ultra/kit`

显示本地化交互提示。自定义绘制也在独立的画布状态内执行。

```ts
export function drawPrompt(c: Ink, g: Game, options?: PromptOptions): PromptLayout | undefined;
```

## [src/kit/sprites.ts](../src/kit/sprites.ts)

签名中使用的本地类型

```ts
type Canvas = CanvasRenderingContext2D;
```

<a id="kit-keeper"></a>

### `keeper`

来自 `project-ultra/kit`

绘制蓝鸮守灯人及其呼吸和眨眼动画。

- 参数 `c`　游戏画布上下文。
- 参数 `x`　脚底中心的横坐标。
- 参数 `y`　脚底中心的纵坐标。
- 参数 `time`　游戏累计秒数。

```ts
export function keeper(c: Canvas, x: number, y: number, time: number): void;
```

<a id="kit-beacon"></a>

### `beacon`

来自 `project-ultra/kit`

绘制铜制航灯。灯芯的亮度随时间变化，点亮后呈暖色。

- 参数 `c`　游戏画布上下文。
- 参数 `x`　灯座底部中心的横坐标。
- 参数 `y`　灯座底部中心的纵坐标。
- 参数 `time`　游戏累计秒数。
- 参数 `on`　航灯是否已被点亮。

```ts
export function beacon(c: Canvas, x: number, y: number, time: number, on: boolean): void;
```

## [src/kit/walkers.ts](../src/kit/walkers.ts)

签名中使用的本地类型

```ts
type Canvas = CanvasRenderingContext2D;
```

<a id="kit-walkerFrame"></a>

### `walkerFrame`

来自 `project-ultra/kit`

当前行走图的未翻转帧。相同造型复用同一画布，便于作为纹理缓存的键。

```ts
export function walkerFrame(i: number, actor: Readonly<Actor>, time: number, down?: boolean): HTMLCanvasElement;
```

<a id="kit-drawWalker"></a>

### `drawWalker`

来自 `project-ultra/kit`

以脚底为锚点的四向行走图。左右共用镜像，正背面分别绘制。

```ts
export function drawWalker(c: Canvas, i: number, actor: Readonly<Actor>, time: number, down?: boolean, lift?: number): void;
```

<a id="kit-drawPortrait"></a>

### `drawPortrait`

来自 `project-ultra/kit`

供对白使用的半身像。与地图角色共享发型和衣装，表情可独立于走路动作。

```ts
export function drawPortrait(c: Canvas, index: number, t: number, talking: boolean, mood?: string): void;
```

## [src/kit/weather/index.ts](../src/kit/weather/index.ts)

<a id="kit-WeatherField"></a>

### `WeatherField`

来自 `project-ultra/kit`

隔离的天气实例。使用独立的粒子池、时钟与随机流，离场自动结束所有监听。

```ts
export class WeatherField {
  readonly scope: GameScope;
  readonly id: string;
  readonly width: number;
  readonly height: number;
  constructor(parent: GameScope, options?: WeatherOptions);
  get state(): Readonly<Weather>;
  get target(): Readonly<Weather>;
  get particles(): Particles<Drift>;
  change(next: Partial<Weather>, seconds?: number): boolean;
  draw(c: Ink): void;
  dispose(): void;
}
```

#### `state`

当前环境和正在过渡到的目标。读取不会触发粒子。

#### `change`

通过 user:weather:before 修改或取消。通过后才发出 user:weather:change。

#### `draw`

在场景后、提示和对白前调用。旧粒子自然退场，独立插件还可覆盖 layers.particle。

#### `dispose`

也可以手动停止。对同一实例重复调用安全。

## [src/kit/weather/model.ts](../src/kit/weather/model.ts)

<a id="kit-phenomena"></a>

### `phenomena`

来自 `project-ultra/kit`

内置的场景天气标识。clear 关闭新粒子的发射，仍可单独为场景染色。

```ts
export const phenomena: readonly [
    "clear",
    "rain",
    "snow",
    "bubbles",
    "petals",
    "embers",
    "fireflies"
];
```

<a id="kit-Phenomenon"></a>

### `Phenomenon`

来自 `project-ultra/kit`

从天气标识表推导的单一天气类型。

```ts
export type Phenomenon = (typeof phenomena)[number];
```

<a id="kit-Weather"></a>

### `Weather`

来自 `project-ultra/kit`

密度是相对于各自基准的百分数，风速为逻辑像素每秒。

```ts
export interface Weather {
  kind: Phenomenon;
  density: number;
  wind: number;
  tint: string;
  wash: number;
}
```

#### `tint`

六位十六进制颜色。只染场景，保持对白和界面原色。

<a id="kit-WeatherOptions"></a>

### `WeatherOptions`

来自 `project-ultra/kit`

场景粒子池与逻辑时钟设置。默认在 768 × 432 逻辑像素内复用 256 个粒子，种子为 7。

```ts
export interface WeatherOptions {
  id?: string;
  width?: number;
  height?: number;
  capacity?: number;
  seed?: number;
  active?: (phase: SimulationPhase) => boolean;
}
```

#### `id`

作为天气事件的目标。省略时使用 weather。

#### `active`

每个模拟步判断是否推进渐变和粒子。省略时跟随全部阶段。

<a id="kit-WeatherChange"></a>

### `WeatherChange`

来自 `project-ultra/kit`

user:weather:before 的切换请求。监听者可修改目标与时长或取消，提交后才发 user:weather:change。

```ts
export interface WeatherChange {
  previous: Readonly<Weather>;
  next: Weather;
  seconds: number;
}
```

#### `seconds`

渐变时间，单位秒。零表示直接就位。

<a id="kit-clearWeather"></a>

### `clearWeather`

来自 `project-ultra/kit`

默认的无风、无染色、无粒子环境。切换单项设置时未指定的字段取这里的值。

```ts
export const clearWeather: Readonly<Weather>;
```

<a id="kit-weatherRanges"></a>

### `weatherRanges`

来自 `project-ultra/kit`

密度百分比、水平风速（逻辑像素每秒）和染色百分比的闭区间。

```ts
export const weatherRanges: {
    readonly density: readonly [
        0,
        100
    ];
    readonly wind: readonly [
        -300,
        300
    ];
    readonly wash: readonly [
        0,
        70
    ];
};
```

<a id="kit-weatherState"></a>

### `weatherState`

来自 `project-ultra/kit`

先检查全部参数再提交，失败时保留旧环境。

```ts
export function weatherState(v: Partial<Weather>, seconds?: number): Readonly<Weather>;
```

## [src/kit/weather/seeds.ts](../src/kit/weather/seeds.ts)

<a id="kit-Drift"></a>

### `Drift`

来自 `project-ultra/kit`

瞬时运动的参数只存在于粒子场。远处的粒子更窄、更慢。

```ts
export interface Drift {
  distance: number;
  origin: number;
  swing: number;
  splash?: boolean;
}
```

## [src/player/activity.ts](../src/player/activity.ts)

<a id="player-ActivityView"></a>

### `ActivityView`

来自 `project-ultra/player`

默认接着底层游戏画面绘制，可先填满整屏替换底图。

```ts
export interface ActivityView extends ActivityOptions {
  opaque?: boolean;
  draw: (c: Ink, activity: Activity) => void;
}
```

#### `opaque`

顶层完全覆盖画布时跳过底层地图、战斗和对白绘制。默认保留底层。

<a id="player-coversScene"></a>

### `coversScene`

来自 `project-ultra/player`

宿主本帧能否省去底层绘图。只查询最上层，透明活动仍显示原场景。

```ts
export function coversScene(events: GameBus): boolean;
```

<a id="player-present"></a>

### `present`

来自 `project-ultra/player`

以当前模式的作用域启动可绘制活动。帧间状态由 step、start 和 end 维护。

```ts
export function present(owner: GameScope, options: ActivityView): Activity;
```

<a id="player-drawActivity"></a>

### `drawActivity`

来自 `project-ultra/player`

自定义 Canvas 宿主在场景和 UI 之后调用。重绘不会提前结算。

```ts
export function drawActivity(c: Ink, events: GameBus): void;
```

## [src/player/arena/abilities.ts](../src/player/arena/abilities.ts)

<a id="player-soulHint"></a>

### `soulHint`

来自 `project-ultra/player`

训练与实战使用同一条、与操作方式相符的提示。

```ts
export function soulHint(a: Arena): string;
```

## [src/player/arena/border.ts](../src/player/arena/border.ts)

<a id="player-traceBoundary"></a>

### `traceBoundary`

来自 `project-ultra/player`

追踪未旋转的边界。绘图前后由调用者控制变换与裁剪。

```ts
export function traceBoundary(c: Ink, board: Board): void;
```

## [src/player/arena/brushes.ts](../src/player/arena/brushes.ts)

<a id="player-ProjectileView"></a>

### `ProjectileView`

来自 `project-ultra/player`

某一颗弹体和它所在战场的绘制上下文。

```ts
export type ProjectileView = BoardView & {
    bullet: Bullet;
};
```

<a id="player-wrapProjectile"></a>

### `wrapProjectile`

来自 `project-ultra/player`

只为指定 kind 的弹体包一层画笔。该作用域结束或调用返回函数后自动撤销。

- 参数 `scope`　当前游戏、战斗或插件的作用域。
- 参数 `kind`　精确匹配 Shot.brush，缺省时匹配 Shot.kind。
- 参数 `paint`　在战斗框局部坐标中绘制，调用 next() 继续下一层或默认图形。
- 参数 `priority`　同类画笔中数值高者先执行。全局 layers.projectile 在最外层。
- **返回值**　解除本次绑定的函数，可反复调用。

```ts
export function wrapProjectile(scope: GameScope, kind: string, paint: Painter<ProjectileView>, priority?: number): Cancel;
```

## [src/player/arena/contacts.ts](../src/player/arena/contacts.ts)

<a id="player-ContactPainter"></a>

### `ContactPainter`

来自 `project-ultra/player`

在战斗框坐标中绘制一次接触，progress 从 0 到 1，返回 true 表示完全替换。

```ts
export type ContactPainter = (c: Ink, event: Readonly<Contact>, progress: number, a: Arena) => boolean;
```

## [src/player/arena/heart.ts](../src/player/arena/heart.ts)

<a id="player-SoulPainter"></a>

### `SoulPainter`

来自 `project-ultra/player`

原点为心的中心，已处理弹跳与方向，intensity 在 0–1 之间。

```ts
export type SoulPainter = (c: Ink, a: Arena, color: string, intensity: number) => void;
```

<a id="player-heartShield"></a>

### `heartShield`

来自 `project-ultra/player`

空心护盾按擦弹强度从亮白回落到灵魂本色，不扩大受击范围。

```ts
export const heartShield: SoulPainter;
```

## [src/player/arena/view.ts](../src/player/arena/view.ts)

<a id="player-ArenaView"></a>

### `ArenaView`

来自 `project-ultra/player`

调试层和自定义弹体画笔。画笔返回 true 时接管默认绘制。

```ts
export interface ArenaView {
  hitboxes?: boolean;
  drawGraze?: SoulPainter | false;
  drawSoul?: SoulPainter;
  drawContact?: import('./contacts.ts').ContactPainter;
  batch?: boolean;
  customKinds?: readonly string[];
  drawBullet?: (c: Ink, b: Bullet, a: Arena) => boolean;
}
```

#### `drawGraze`

擦弹画笔位于弹幕下方，false 只关闭外沿，不影响判定与计分。

#### `drawSoul`

自定义灵魂本体，强度为无敌闪烁透明度。

#### `drawContact`

每次接触的粒子效果。返回 true 代替默认火花。

#### `batch`

为密集普通弹启用合批，默认自动选择。设为 false 可逐发比对。

#### `customKinds`

画笔只处理这些 kind。未声明时，有自定义画笔的场景始终逐弹绘制。

<a id="player-drawArena"></a>

### `drawArena`

来自 `project-ultra/player`

与物理模拟使用同一个旋转中心，支持指针逆变换和可视化判定。

```ts
export function drawArena(c: Ink, a: Arena, options?: ArenaView): void;
```

## [src/player/attachment.ts](../src/player/attachment.ts)

<a id="player-AttachmentLayer"></a>

### `AttachmentLayer`

来自 `project-ultra/player`

地图人物、NPC、战斗队员及敌人。

```ts
export type AttachmentLayer = 'walker' | 'npc' | 'party' | 'enemy';
```

<a id="player-AttachmentView"></a>

### `AttachmentView`

来自 `project-ultra/player`

按绘制层推导当前帧的视图。挂件在同步回调中读取宿主、画布与姿态，离开回调后请勿留存。

```ts
export type AttachmentView<K extends AttachmentLayer> = Parameters<(typeof layers)[K]['draw']>[1];
```

<a id="player-AttachmentPose"></a>

### `AttachmentPose`

来自 `project-ultra/player`

原点默认是脚底，敌方原点在敌人中心。偏移与旋转跟随角色层的缩放、位移与透明度。

```ts
export interface AttachmentPose {
  dx?: number;
  dy?: number;
  angle?: number;
  scale?: number;
  flip?: boolean;
  opacity?: number;
  behind?: boolean;
  snap?: boolean;
}
```

#### `angle`

旋转角，单位为弧度。

#### `snap`

默认就近取整。平滑移动时可关闭。

<a id="player-Attachment"></a>

### `Attachment`

来自 `project-ultra/player`

locate 可返回自定义字段供 draw 使用。返回空表示本帧隐藏。

```ts
export interface Attachment<K extends AttachmentLayer, P extends AttachmentPose = AttachmentPose> {
  locate: (view: Readonly<AttachmentView<K>>) => P | undefined;
  draw: (view: Readonly<AttachmentView<K>>, pose: Readonly<P>) => void;
  priority?: number;
}
```

<a id="player-bindAttachment"></a>

### `bindAttachment`

来自 `project-ultra/player`

绑定到一个表现层，可在角色前或后绘制。返回值或作用域结束时解除。

draw 的原点在偏移后的位置。重复使用同一角色层画装饰时跳过自身，避免递归。
未命中条件时不分配画布状态，出错时沿用 PaintLayer 的诊断与回退。
- **返回值**　主动解除绑定的函数。传入的作用域结束时也会自动解除。

```ts
export function bindAttachment<K extends AttachmentLayer, P extends AttachmentPose = AttachmentPose>(scope: GameScope, layer: K, options: Attachment<K, P>): Cancel;
```

## [src/player/audio.ts](../src/player/audio.ts)

<a id="player-playEffect"></a>

### `playEffect`

来自 `project-ultra/player`

在音效总线上即时播放自己的合成音色层或录音，不占用内置事件名。

整组校验通过后才安排第一个声部。设备未解锁、静音或暂停时返回 false。

```ts
export function playEffect(source: readonly Tone[] | AudioEffect): boolean;
```

<a id="player-unlock"></a>

### `unlock`

来自 `project-ultra/player`

在键盘或指针的用户手势内调用。设备不可用或浏览器拒绝自动播放时继续静默运行。

```ts
export function unlock(): void;
```

<a id="player-toggleAudio"></a>

### `toggleAudio`

来自 `project-ultra/player`

开关配乐和音效。关闭时立即断开所有声音，返回切换后的开关状态。

```ts
export function toggleAudio(): boolean;
```

<a id="player-sfx"></a>

### `sfx`

来自 `project-ultra/player`

触发一次操作音或游戏事件音。高频重复事件由播放器限流。

- 参数 `cue`　音效事件名。
- 参数 `voice`　对白声库的非负整数 ID。

```ts
export function sfx(cue: Cue, voice?: number): void;
```

<a id="player-music"></a>

### `music`

来自 `project-ultra/player`

选择场景配乐，重复选择同一场景不会重新起奏。

- 参数 `value`　内置曲名、off、分声部乐谱或已解码的循环音轨。可在首次手势前预选。

```ts
export function music(value: Score): void;
```

<a id="player-pauseAudio"></a>

### `pauseAudio`

来自 `project-ultra/player`

暂停时停止发声并保留乐曲步号。恢复时从下一步继续。

```ts
export function pauseAudio(value: boolean): void;
```

<a id="player-setMix"></a>

### `setMix`

来自 `project-ultra/player`

平滑调整三条独立总线的音量，超出范围自动限制。

- 参数 `music`　配乐音量 0 至 1，默认 0.62。
- 参数 `sound`　音效音量 0 至 1，默认 0.86。
- 参数 `dialogue`　对白音量 0 至 1，调用时省略则跟随音效音量。

```ts
export function setMix(music: number, sound: number, dialogue?: number): void;
```

<a id="player-disposeAudio"></a>

### `disposeAudio`

来自 `project-ultra/player`

宿主卸载最后一个播放器时释放共享设备、计时器和所有声音。

```ts
export function disposeAudio(): void;
```

## [src/player/battle.ts](../src/player/battle.ts)

<a id="player-PartyPose"></a>

### `PartyPose`

来自 `project-ultra/player`

由实际指令派生的队友姿势。

```ts
export type PartyPose = 'idle' | 'guard' | 'hit' | 'attack' | 'ko' | 'walk' | 'cast' | 'act' | 'item' | 'victory';
```

<a id="player-Skin"></a>

### `Skin`

来自 `project-ultra/player`

可替换的美术接口。默认战斗布局按在场人数排列，超过三人使用多列。

```ts
export interface Skin {
  colors: string[];
  extraColors?: readonly string[];
  arena?: ArenaView;
  bubbles?: BubbleTheme;
  gauge?: TensionStyle;
  targets?: TargetStyle;
  aim?: AimStyle;
  cards?: PartyCardStyle;
  list?: ListStyle;
  strike?: StrikeStyle;
  labels?: 'always' | 'changes' | 'never';
  drawParty(c: Ink, i: number, x: number, y: number, time: number, pose: PartyPose, action?: ActionPose): void;
  drawEnemy(c: Ink, i: number, x: number, y: number, time: number, mercy: number, encounter: Encounter, pose: EnemyPose): void;
  drawMap(c: Ink, game: Game, time: number): void;
  background?(c: Ink, time: number, encounter: Encounter): void;
}
```

#### `extraColors`

超出 colors 长度的队员依次循环使用这些颜色，可用于临时援军。

#### `arena`

自定义绘制弹体或叠加调试判定。训练与剧情共用。

#### `cards`

队员卡的血量、头像、护盾和文字。每个队员均可用 styles.card 继续覆盖。

#### `labels`

敌人头顶或旁边的额外状态条。默认只在行动结算的数值变化后短暂出现。

<a id="player-drawBattle"></a>

### `drawBattle`

来自 `project-ultra/player`

渲染完整战斗帧，保持战斗模型不变。

```ts
export function drawBattle(c: Ink, b: Encounter, time: number, skin: Skin, story?: boolean): void;
```

## [src/player/battle/aim.ts](../src/player/battle/aim.ts)

签名中使用的本地类型

```ts
type Side = (typeof sides)[number];
```

<a id="player-AimStyle"></a>

### `AimStyle`

来自 `project-ultra/player`

每个被选目标可独立改变。位移、间距、摆幅和大小均按战斗画布像素计。

```ts
export interface AimStyle {
  shape?: 'arrow' | 'chevron' | 'diamond' | 'brackets' | 'hidden';
  side?: Side | 'auto';
  color?: string;
  shadow?: string;
  size?: number;
  gap?: number;
  dx?: number;
  dy?: number;
  pulse?: number;
  others?: number;
  contain?: boolean;
}
```

#### `others`

未选中敌人的不透明度百分数。设为 100 不压暗。

#### `contain`

默认把标记限制在舞台内。需要从画面外飞入时可关掉。

<a id="player-AimContext"></a>

### `AimContext`

来自 `project-ultra/player`

x、y 是立绘中心。body 是姿势和缩放后的实际标记参考框，target 与菜单读数同源。

```ts
export interface AimContext extends BattleView, Point {
  index: number;
  pose: EnemyPose;
  scale: number;
  body: Rect;
  target: TargetReadout;
}
```

<a id="player-AimLayout"></a>

### `AimLayout`

来自 `project-ultra/player`

marker 是本帧的图形范围，bounds 包含摆动与描边，可留给字幕避让。

```ts
export interface AimLayout {
  marker: Rect;
  bounds: Rect;
  side: Side;
}
```

<a id="player-AimView"></a>

### `AimView`

来自 `project-ultra/player`

标记层收到的单帧视图。沿用目标身份与当前立绘坐标，style 已合并各层覆盖。

```ts
export interface AimView extends AimContext, AimLayout {
  style: Readonly<AimStyle>;
}
```

<a id="player-aimLayout"></a>

### `aimLayout`

来自 `project-ultra/player`

给自绘组件求贴近目标的一侧和占位。优先留在场内，其次避开队友、TP 和其他立绘。

- 参数 `body`　画布上的角色矩形。
- 参数 `occupied`　除本人外已保留的区域。默认自动选择，指定边时不换边。
- 参数 `time`　演出秒数。运动只影响图形位置，不影响方向的选择。

```ts
export function aimLayout(body: Rect, style?: Readonly<AimStyle>, occupied?: readonly Rect[], time?: number): AimLayout;
```

<a id="player-paintAim"></a>

### `paintAim`

来自 `project-ultra/player`

在自定义图层中单独复用默认标记。角标不会在敌人身体中央填色。

```ts
export function paintAim({ c, marker: r, side, style }: Readonly<AimView>): void;
```

## [src/player/battle/backdrop.ts](../src/player/battle/backdrop.ts)

<a id="player-repeats"></a>

### `repeats`

来自 `project-ultra/player`

允许空白、水平重复、垂直重复或铺满整个裁剪区。

```ts
export const repeats: readonly [
    "none",
    "x",
    "y",
    "both"
];
```

<a id="player-blends"></a>

### `blends`

来自 `project-ultra/player`

布景支持的画布合成模式。每层绘制后恢复上层设置。

```ts
export const blends: readonly [
    "source-over",
    "lighter",
    "screen",
    "multiply"
];
```

<a id="player-BackdropStyle"></a>

### `BackdropStyle`

来自 `project-ultra/player`

中心点与速度使用逻辑像素和秒，角度和角速度使用度。透明度、播放速率与缩放均以 1 为原值。

```ts
export interface BackdropStyle {
  clip: string;
  x: number;
  y: number;
  scale?: number;
  rate?: number;
  opacity?: number;
  vx?: number;
  vy?: number;
  angle?: number;
  spin?: number;
  repeat?: (typeof repeats)[number];
  blend?: (typeof blends)[number];
}
```

<a id="player-BackdropView"></a>

### `BackdropView`

来自 `project-ultra/player`

单层绘制钩子收到的战况、实例编号、图集引用及当前条件下的样式。

```ts
export type BackdropView = BattleView & {
    id: string;
    source: string;
    asset: SpriteAsset;
    style: Readonly<BackdropStyle>;
};
```

<a id="player-drawBackdrop"></a>

### `drawBackdrop`

来自 `project-ultra/player`

支持任意裁切图集。重复步距取未裁切帧，避免眨眼或裁边改变滚动速度。

```ts
export function drawBackdrop(c: Ink, asset: SpriteAsset, style: Readonly<BackdropStyle>, time: number, bounds?: Readonly<Rect>): void;
```

## [src/player/battle/badges.ts](../src/player/battle/badges.ts)

签名中使用的本地类型

```ts
type Mark = Pick<TargetBadgeView, 'badge' | 'scale' | 'hidden'> & {
    width: number;
};
```

<a id="player-TargetBadge"></a>

### `TargetBadge`

来自 `project-ultra/player`

跟在名字之后的图标或短标签。图案用 # 表示实心像素。width 可给自定义绘制预留宽度。

```ts
export interface TargetBadge {
  id: string;
  color: string;
  glyph?: readonly string[];
  text?: string;
  duration?: string;
  detail?: string;
  width?: number;
  maxWidth?: number;
}
```

#### `duration`

聚焦时可显示的两种补充说明。与列表文字分开，可覆盖或删除。

#### `maxWidth`

自动测量文字时的最大占位宽度。默认 72，仍受状态区总宽度限制。

<a id="player-TargetBadgeView"></a>

### `TargetBadgeView`

来自 `project-ultra/player`

标记的实际占地。hidden 仅在末尾的汇总格有内容。

```ts
export interface TargetBadgeView extends TargetView {
  badge: TargetBadge;
  rect: Rect;
  scale: number;
  hidden: readonly TargetBadge[];
}
```

<a id="player-paintTargetBadge"></a>

### `paintTargetBadge`

来自 `project-ultra/player`

绘制单个目标状态。范围小于图案时按调用者提供的占地裁剪。

```ts
export function paintTargetBadge({ c, badge, rect, scale, style }: Readonly<TargetBadgeView>): void;
```

## [src/player/battle/cards.ts](../src/player/battle/cards.ts)

<a id="player-PartyCardStyle"></a>

### `PartyCardStyle`

来自 `project-ultra/player`

每张队员卡可单独设定外观。字号和尺寸以逻辑像素计，低血量阈值为 0 至 100。

```ts
export interface PartyCardStyle {
  portrait?: 'native' | 'hidden' | 'always';
  numbers?: 'fraction' | 'hp' | 'percent' | 'hidden';
  status?: 'cycle' | 'first' | 'hidden';
  seconds?: number;
  segments?: number;
  barHeight?: number;
  barWidth?: number;
  lowAt?: number;
  nameSize?: number;
  statusSize?: number;
  hpSize?: number;
  font?: string;
  background?: string;
  color?: string;
  fill?: string;
  empty?: string;
  shield?: string;
  ink?: string;
  low?: string;
  down?: string;
  hpLabel?: string;
}
```

#### `portrait`

native 在至少 160 像素宽时显示，always 在最窄六人卡上也留出头像。

#### `seconds`

两个效果轮换显示之间的秒数。

#### `segments`

每段之间留一个像素。设为 1 使用连续条。

#### `color`

默认沿用队员颜色，可单独设置血条与盾条。

<a id="player-PartyCardBand"></a>

### `PartyCardBand`

来自 `project-ultra/player`

原阵列下标 index 与当前分页 first 在成员离场与翻页时仍和指令层对齐。

```ts
export interface PartyCardBand {
  x: number;
  w: number;
  index: number;
  first: number;
}
```

<a id="player-PartyCardContext"></a>

### `PartyCardContext`

来自 `project-ultra/player`

pose 是该帧正在演出的值，可能落后于 combat 的结算结果。trail 是带延迟的生命槽位置。

```ts
export interface PartyCardContext extends BattleView, PartyCardBand {
  unit: string;
  name: string;
  active: boolean;
  picking: boolean;
  marked: boolean;
  hit: boolean;
  plan?: Command['kind'];
  accent: string;
  pose: Readonly<HeroPose>;
  maxHp: number;
  shield: number;
  trail: number;
}
```

<a id="player-PartyCardLayout"></a>

### `PartyCardLayout`

来自 `project-ultra/player`

numbers 和 bar 是血量读数和槽的实际范围。文字区与头像互相独立。

```ts
export interface PartyCardLayout {
  panel: Rect;
  portrait?: Rect;
  title: Rect;
  numbers: Rect;
  bar: Rect;
  compact: boolean;
}
```

<a id="player-PartyCardView"></a>

### `PartyCardView`

来自 `project-ultra/player`

可由 layers.card、layers.life 或自定义画笔消费的完整快照。drawPortrait 会沿用精灵扩展层。

```ts
export interface PartyCardView extends PartyCardContext, PartyCardLayout {
  style: Readonly<PartyCardStyle>;
  color: string;
  drawPortrait: (area: Rect) => void;
}
```

<a id="player-partyCardLayout"></a>

### `partyCardLayout`

来自 `project-ultra/player`

以当前页的真实卡宽计算排版。四人保留头像，窄卡生命数字独占一行。

```ts
export function partyCardLayout({ x, w, picking, active }: Pick<PartyCardContext, 'x' | 'w' | 'picking' | 'active'>, s?: PartyCardStyle): PartyCardLayout;
```

## [src/player/battle/description.ts](../src/player/battle/description.ts)

<a id="player-DescriptionView"></a>

### `DescriptionView`

来自 `project-ultra/player`

已按画布实测宽度断行的说明，页码从 0 起。

```ts
export interface DescriptionView extends ListView {
  rect: Rect;
  hint: string;
  lines: readonly string[];
  page: number;
  pages: number;
  size: number;
  lineHeight: number;
  warning: boolean;
}
```

<a id="player-paintDescription"></a>

### `paintDescription`

来自 `project-ultra/player`

绘制当前条目的说明、所缺 TP、翻页和返回提示，均限制在右栏。

```ts
export function paintDescription(view: Readonly<DescriptionView>): void;
```

## [src/player/battle/entries.ts](../src/player/battle/entries.ts)

<a id="player-ListStyle"></a>

### `ListStyle`

来自 `project-ultra/player`

行动、法术、背包和自定义分支的共同外观。所有尺寸均为逻辑像素。

```ts
export interface ListStyle extends Typeface {
  helpers?: 'faces' | 'marks' | 'hidden';
  prices?: 'line' | 'hint' | 'both' | 'hidden';
  priceSize?: number;
  hintSize?: number;
  hintSeconds?: number;
  color?: string;
  selected?: string;
  muted?: string;
  price?: string;
  divider?: string;
  warning?: string;
  hintPage?: number;
}
```

#### `hintPage`

允许脚本自行控制说明分页，从 0 起。

<a id="player-ListRow"></a>

### `ListRow`

来自 `project-ultra/player`

每项在本帧的战斗上下文。owner 是行动所属对手的稳定 ID，法术、物品和普通分支不带此值。

```ts
export interface ListRow extends BattleView {
  button: MenuButton;
  selected: boolean;
  owner?: string;
}
```

<a id="player-ListView"></a>

### `ListView`

来自 `project-ultra/player`

合并样式后的子菜单条目。

```ts
export interface ListView extends ListRow {
  style: ListStyle;
  skin: Skin;
  price?: {
      label: string;
      size: number;
      width: number;
  };
}
```

<a id="player-HelperView"></a>

### `HelperView`

来自 `project-ultra/player`

协作头像单独裁切，index 为队员实际下标。

```ts
export interface HelperView extends ListView {
  index: number;
  rect: Rect;
  unavailable: boolean;
}
```

<a id="player-paintHelper"></a>

### `paintHelper`

来自 `project-ultra/player`

复用队伍状态栏原画，先裁切再按像素比例缩放，队员不可用时在角落标记。

```ts
export function paintHelper(view: Readonly<HelperView>): void;
```

<a id="player-paintEntry"></a>

### `paintEntry`

来自 `project-ultra/player`

统一计算价格、头像与名称占地。价格过长时先让给名称，说明区仍能查看。

```ts
export function paintEntry(view: Readonly<ListView>): boolean;
```

## [src/player/battle/formation.ts](../src/player/battle/formation.ts)

<a id="player-EnemyPlacement"></a>

### `EnemyPlacement`

来自 `project-ultra/player`

立绘中心与缩放。clearance 可指定左侧给身体让出的距离。

```ts
export interface EnemyPlacement extends Point {
  scale: number;
  clearance?: number;
  extent?: Rect;
  reflow?: number;
}
```

#### `extent`

相对中心且尚未缩放的立绘占区。选敌标记和说明会随姿势移动并给画面让位。

#### `reflow`

在场人数或排位改变时的过渡秒数，默认 0.24。设为 0 可立即定位。

<a id="player-FormationContext"></a>

### `FormationContext`

来自 `project-ultra/player`

shift 从站定的 0 到闪避期间的 1，entrance 为尚未完成的入场比例。

```ts
export interface FormationContext {
  battle: Encounter;
  index: number;
  slot: number;
  count: number;
  shift: number;
  entrance: number;
}
```

<a id="player-enemySlots"></a>

### `enemySlots`

来自 `project-ultra/player`

当前占据敌方舞台的稳定下标。刚刚结束战斗的个体保留原位直至整段行动播完。

```ts
export function enemySlots(battle: Encounter): number[];
```

<a id="player-PartyPlacement"></a>

### `PartyPlacement`

来自 `project-ultra/player`

队员脚下坐标和缩放。

```ts
export interface PartyPlacement extends Point {
  scale: number;
}
```

<a id="player-PartyFormationContext"></a>

### `PartyFormationContext`

来自 `project-ultra/player`

index 始终是队伍中的稳定下标，slot 为本次显示的站位。

```ts
export interface PartyFormationContext {
  battle: Encounter;
  index: number;
  slot: number;
  count: number;
  entrance: number;
}
```

<a id="player-partyAnchor"></a>

### `partyAnchor`

来自 `project-ultra/player`

默认的队员站位。三人以上排成多列，给左侧 TP 条和中央战斗框留出空间。

```ts
export function partyAnchor(count: number, slot: number): PartyPlacement;
```

<a id="player-partyPlacement"></a>

### `partyPlacement`

来自 `project-ultra/player`

查询队员站位并应用样式。移动、受击和出招在此基础上叠加。

```ts
export function partyPlacement(battle: Encounter, index: number, entrance?: number, slots?: readonly number[]): PartyPlacement;
```

<a id="player-foeAnchor"></a>

### `foeAnchor`

来自 `project-ultra/player`

默认站位，无需创建战斗，可用于美术工具和对白预览。

```ts
export function foeAnchor(count: number, index: number, shift?: number, entrance?: number): Point;
```

<a id="player-enemyPlacement"></a>

### `enemyPlacement`

来自 `project-ultra/player`

将当前遭遇的样式按一次采样合并。传入相同的过渡进度可以将插件特效对齐到敌人。

```ts
export function enemyPlacement(battle: Encounter, index: number, shift?: number, entrance?: number, slots?: readonly number[]): EnemyPlacement;
```

## [src/player/battle/gauge-geometry.ts](../src/player/battle/gauge-geometry.ts)

<a id="player-TensionFlow"></a>

### `TensionFlow`

来自 `project-ultra/player`

TP 增加时前沿移动的方向。

```ts
export type TensionFlow = 'up' | 'down' | 'left' | 'right';
```

<a id="player-TensionLayout"></a>

### `TensionLayout`

来自 `project-ultra/player`

label 是读数的占位，baseline 是百分数首行中心。meterOnly 或 hidden 时不分配读数位置。

```ts
export interface TensionLayout {
  track: Rect;
  fill: Rect;
  label?: Rect;
  side: 'left' | 'right' | 'hidden';
  flow?: TensionFlow;
  baseline: number;
  line: number;
  size: number;
}
```

#### `flow`

省略时自下向上。读数无论朝向都保持正立。

<a id="player-tensionLevel"></a>

### `tensionLevel`

来自 `project-ultra/player`

把百分数转换为画布上的像素位置。竖槽返回 Y，横槽返回 X。超出范围时取最近端点。

```ts
export function tensionLevel({ fill, flow }: TensionLayout, percent: number): number;
```

<a id="player-tensionPoint"></a>

### `tensionPoint`

来自 `project-ultra/player`

取前沿的中点。例如将跳动的数字、粒子起点或点击区与运动中的槽体绑定。

```ts
export function tensionPoint(layout: TensionLayout, percent: number): Point;
```

<a id="player-tensionRange"></a>

### `tensionRange`

来自 `project-ultra/player`

两个读数之间的实际占位，包括反向、空区间和入场中途。

```ts
export function tensionRange(layout: TensionLayout, from: number, to: number): Rect;
```

<a id="player-tensionLayout"></a>

### `tensionLayout`

来自 `project-ultra/player`

对左右两侧的入场同步做平移。若指定一侧容不下读数，自动改用另一侧。

```ts
export function tensionLayout(style?: Readonly<TensionStyle>, opening?: number): TensionLayout;
```

## [src/player/battle/gauge-label.ts](../src/player/battle/gauge-label.ts)

<a id="player-paintTensionLabel"></a>

### `paintTensionLabel`

来自 `project-ultra/player`

自绘标题和读数。达到 100 时可在 MAX 与实际百分数之间选择。

```ts
export function paintTensionLabel(view: Readonly<TensionPart>): void;
```

## [src/player/battle/gauge-marks.ts](../src/player/battle/gauge-marks.ts)

<a id="player-TensionMark"></a>

### `TensionMark`

来自 `project-ultra/player`

标记的百分数 at 取 0 至 100。自动生成的魔法费用同时给出原阵列的 actor 和技能下标 skill。

```ts
export interface TensionMark {
  readonly id: string;
  readonly at: number;
  readonly actor?: number;
  readonly skill?: number;
}
```

<a id="player-TensionMarkView"></a>

### `TensionMarkView`

来自 `project-ultra/player`

相同费用合并为一个刻度，marks 保留每一项。state 只说明 TP 预算，不保证满足行动的其他前提。

```ts
export interface TensionMarkView extends TensionPart {
  readonly marks: readonly TensionMark[];
  readonly state: 'ready' | 'locked' | 'held' | 'income';
  readonly rect: Rect;
  readonly edge: 'left' | 'right' | 'top' | 'bottom';
  readonly ink: string;
}
```

<a id="player-tensionMarks"></a>

### `tensionMarks`

来自 `project-ultra/player`

自定义门槛与当前在场者的非零魔法费用。按照百分比排序，相同费用保持原顺序。

```ts
export function tensionMarks(b: Encounter, s?: Pick<TensionStyle, 'marks' | 'skills'>): TensionMark[];
```

<a id="player-tensionMarkLayout"></a>

### `tensionMarkLayout`

来自 `project-ultra/player`

为每个不同的费用求画面位置。相邻刻度共存时先绘制离余额较远的，避免盖住最接近的提示。

```ts
export function tensionMarkLayout(view: Readonly<TensionPart>): TensionMarkView[];
```

<a id="player-paintTensionMark"></a>

### `paintTensionMark`

来自 `project-ultra/player`

朝向槽内的像素箭头。亮色为已达到，紫色为已预留，青色为本轮计划带来的收入。

```ts
export function paintTensionMark({ c, ink, rect: r, edge, state }: TensionMarkView): void;
```

## [src/player/battle/gauge.ts](../src/player/battle/gauge.ts)

<a id="player-TensionStyle"></a>

### `TensionStyle`

来自 `project-ultra/player`

x、y 指槽的左上角。默认预留 36 像素给侧标。时长为秒，0 关闭入场。

```ts
export interface TensionStyle extends Typeface {
  x?: number;
  y?: number;
  flow?: TensionFlow;
  width?: number;
  height?: number;
  enter?: number;
  title?: string;
  labelBack?: string;
  labelOpacity?: number;
  fill?: string;
  dark?: string;
  full?: string;
  edge?: string;
  empty?: string;
  cost?: string;
  shortfall?: string;
  reserved?: string;
  income?: string;
  ink?: string;
  darkFull?: string;
  labelSide?: 'auto' | 'left' | 'right' | 'hidden';
  digits?: 'native' | 'printed' | 'numeric';
  ticks?: number;
  skills?: 'hidden' | 'actor' | 'team';
  marks?: readonly TensionMark[];
  reached?: string;
  unreached?: string;
  meterOnly?: boolean;
}
```

#### `flow`

填充方向。默认 up，横置时沿用同一组厚度与长度，读数仍然正立。

#### `width`

槽体厚度。

#### `height`

槽体长度。竖槽最多 267，横槽最多 544。

#### `labelBack`

读数背板颜色。labelOpacity 为 0 时沿用透明底。

#### `labelOpacity`

读数背板强度 0 至 100，默认 0。与槽体、数值、入场动画分别合成。

#### `income`

尚未结算的回合内收入。

#### `digits`

默认使用点阵和 MAX，printed 使用字体，numeric 在满槽时仍写 100%。

#### `ticks`

均分轨道的内部刻度数量，0 至 10。

#### `skills`

可选的技能费用刻度。actor 只标当前选令者，team 标所有可行动成员。

#### `meterOnly`

不显示标题和数字，便于另一个组件单独接管读数。

<a id="player-TensionView"></a>

### `TensionView`

来自 `project-ultra/player`

amount 跟随当前演出拍点，front 和 trail 为平滑后的百分比。readout 是逻辑层即时读数。

```ts
export interface TensionView extends BattleView {
  readout: TensionReadout;
  style: TensionStyle;
  amount: number;
  front: number;
  trail: number;
  opening: number;
  pulse: number;
}
```

<a id="player-TensionPart"></a>

### `TensionPart`

来自 `project-ultra/player`

槽体与侧标分别进入独立的画笔层。两者共享同一位置与换色结果。

```ts
export interface TensionPart extends TensionView {
  layout: TensionLayout;
  color: string;
}
```

<a id="player-paintTensionFill"></a>

### `paintTensionFill`

来自 `project-ultra/player`

槽体、尾迹、消费区间和收支。可以只替换本层并保留默认侧标。

```ts
export function paintTensionFill(view: Readonly<TensionPart>): void;
```

<a id="player-paintTension"></a>

### `paintTension`

来自 `project-ultra/player`

既可替换整个 TP 组件，也可以通过 gaugeFill 和 gaugeLabel 只替换一个部分。

```ts
export function paintTension(view: Readonly<TensionView>): void;
```

## [src/player/battle/hit.ts](../src/player/battle/hit.ts)

签名中使用的本地类型

```ts
type Tool = Rect & {
    action: Exclude<MenuHit, number>;
    label: string;
};
```

<a id="player-MenuHit"></a>

### `MenuHit`

来自 `project-ultra/player`

数字表示当前选项索引，字符串表示翻页或退回操作。

```ts
export type MenuHit = number | 'previous' | 'next' | 'back' | 'menu';
```

<a id="player-menuHit"></a>

### `menuHit`

来自 `project-ultra/player`

用逻辑屏幕像素解析一次指针命中。无命中返回 undefined，不执行指令。

```ts
export function menuHit(b: Encounter, p: Point): MenuHit | undefined;
```

## [src/player/battle/hud.ts](../src/player/battle/hud.ts)

<a id="player-partyCards"></a>

### `partyCards`

来自 `project-ultra/player`

当前页的在场成员及对应的面板像素范围，换阵或选中远端队友时与指令、点击区域一同更新。

```ts
export function partyCards(b: Encounter, actor?: number): {
    x: number;
    w: number;
    first: number;
    index: number;
}[];
```

<a id="player-paintPartyCard"></a>

### `paintPartyCard`

来自 `project-ultra/player`

标准队员卡。头像、状态文字和生命区各自占位，替换生命画笔不改变行动输入或选敌。

```ts
export function paintPartyCard(v: PartyCardView): void;
```

## [src/player/battle/life.ts](../src/player/battle/life.ts)

<a id="player-lifeText"></a>

### `lifeText`

来自 `project-ultra/player`

同一套测量供画布、皮肤和无障碍层取值。过长时依次退回当前值和百分比，永不输出带省略号的数值。

```ts
export function lifeText(c: Ink, hp: number, maxHp: number, width: number, style?: PartyCardStyle, compact?: boolean): {
    current: string;
    suffix: string;
    value: string;
    size: number;
    width: number;
} | undefined;
```

<a id="player-paintPartyLife"></a>

### `paintPartyLife`

来自 `project-ultra/player`

绘制当前生命、延迟伤害、剩余护盾和数值。盾用独立的上沿，宽度相对于最大生命，溢出不越界。

```ts
export function paintPartyLife(v: PartyCardView): void;
```

## [src/player/battle/numbers.ts](../src/player/battle/numbers.ts)

签名中使用的本地类型

```ts
type Mark = Point & Partial<EnemyPlacement>;
```

<a id="player-HealthNumberView"></a>

### `HealthNumberView`

来自 `project-ultra/player`

age 单位为秒。from、value 来自演出中的状态，amount 为有符号变化量。坐标为文字中心。

```ts
export interface HealthNumberView extends BattleView, Point {
  side: 'enemy' | 'party';
  index: number;
  age: number;
  from: number;
  value: number;
  amount: number;
  message: string;
  size: number;
  maxWidth: number;
  color: string;
  outline: string;
  opacity: number;
}
```

<a id="player-paintHealthNumber"></a>

### `paintHealthNumber`

来自 `project-ultra/player`

插件可按阵营、技能或本次变化量重绘。默认描边与前景使用相同宽度。

```ts
export function paintHealthNumber(v: Readonly<HealthNumberView>): void;
```

## [src/player/battle/relations.ts](../src/player/battle/relations.ts)

签名中使用的本地类型

```ts
type Side = 'party' | 'enemy';
type Selection = number | readonly number[];
```

<a id="player-BattleRelation"></a>

### `BattleRelation`

来自 `project-ultra/player`

self 是本次动作涉及的全部个体，ally 是同阵营其他活跃个体，opponent 是对方活跃个体。

```ts
export type BattleRelation = 'self' | 'ally' | 'opponent';
```

<a id="player-battleSlots"></a>

### `battleSlots`

来自 `project-ultra/player`

选择可参与一次演出的槽位。主体可以刚倒地。旁观者必须仍在场，候补不参与。

```ts
export function battleSlots(b: Encounter, side: Side, indices: Selection, relation?: BattleRelation): string[];
```

<a id="player-fireBattleArt"></a>

### `fireBattleArt`

来自 `project-ultra/player`

从同一视角派发任意输入。例如动作名 nod 会分发 self/nod、ally/nod、opponent/nod。组内重复下标只触发一次。

```ts
export function fireBattleArt(d: SpriteDirector, b: Encounter, side: Side, indices: Selection, input: string): number;
```

## [src/player/battle/target-caption.ts](../src/player/battle/target-caption.ts)

<a id="player-TargetCaptionView"></a>

### `TargetCaptionView`

来自 `project-ultra/player`

名称被截短、属性受限或说明栏空间不足时的目标说明。

```ts
export interface TargetCaptionView extends TargetView {
  rect: Rect;
  name: string;
  note: string;
  warning: boolean;
  page?: number;
  pages?: readonly string[];
  progress?: number;
}
```

#### `page`

当前页从 0 开始。多页时 progress 从 0 走向 1。

<a id="player-captionSpace"></a>

### `captionSpace`

来自 `project-ultra/player`

在战场内寻找最接近期望中心的横向空位。按整宽优先，保留左边栏，空间不足时允许缩短。

```ts
export function captionSpace(blocks: readonly Rect[], width: number, height: number, center?: Point): Rect | undefined;
```

<a id="player-paintTargetCaption"></a>

### `paintTargetCaption`

来自 `project-ultra/player`

绘制一个可单独替换的目标名牌。只压缩到整数小字号，过长时在字素间省略。

```ts
export function paintTargetCaption({ c, name, note, rect, style, warning, pages, page, progress, }: Readonly<TargetCaptionView>): void;
```

## [src/player/battle/target-geometry.ts](../src/player/battle/target-geometry.ts)

<a id="player-TargetColumn"></a>

### `TargetColumn`

来自 `project-ultra/player`

表头与行共享的列。inline 表示无法对齐时在条内绘制属性名。

```ts
export interface TargetColumn {
  meter: TargetMeter;
  rect: Rect;
  heading: boolean;
  inline?: boolean;
}
```

<a id="player-targetLayout"></a>

### `targetLayout`

来自 `project-ultra/player`

测量当前行。列从右向左预留，名称和标记使用剩余空间，双栏分页留出左上角的按钮区域。

```ts
export function targetLayout(button: MenuButton, style: Readonly<TargetStyle>, header?: readonly TargetColumn[]): {
    left: number;
    center: number;
    space: number;
    headingRight: number;
    columns: TargetColumn[];
};
```

## [src/player/battle/target-stat.ts](../src/player/battle/target-stat.ts)

<a id="player-paintTargetStat"></a>

### `paintTargetStat`

来自 `project-ultra/player`

高对比像素条。文字宽度按实际字体测量，越界读数只裁剪图形。

```ts
export function paintTargetStat({ c, style, meter, rect, button, heading, inline, }: Readonly<TargetStatView>): void;
```

## [src/player/battle/targets.ts](../src/player/battle/targets.ts)

<a id="player-TargetMeter"></a>

### `TargetMeter`

来自 `project-ultra/player`

一栏读数。fraction 在 0 至 1 之间。文字可用问号或留空，真实数值不会被改变。

```ts
export interface TargetMeter {
  id: string;
  title: string;
  fraction: number;
  next?: number;
  previewNote?: string;
  text: string;
  fill: string;
  empty: string;
  ink?: string;
  limit?: number;
  locked?: string;
}
```

#### `next`

可选的新位置。按 0 到 1 表达本栏的试算值，主动填写时优先于内置的回合试算。

#### `previewNote`

聚焦此行时加入名牌的预览说明。

#### `limit`

当前阶段的阈值，单位比例。省略时没有刻度。

#### `locked`

暂不可用时的文字说明。标记和进度分别保留。

<a id="player-TargetStyle"></a>

### `TargetStyle`

来自 `project-ultra/player`

一个目标的名称、图标和读数。默认 HP 向上取整，饶恕值达到 100 时显示星标。

```ts
export interface TargetStyle extends Typeface {
  name?: string;
  color?: string;
  accent?: string | false;
  badges?: readonly TargetBadge[];
  meters?: readonly TargetMeter[];
  forecast?: 'hidden' | 'focused' | 'candidates';
  gainColor?: string;
  lossColor?: string;
  meterWidth?: number;
  meterHeight?: number;
  valueSize?: number;
  headingSize?: number;
  lockColor?: string;
  headings?: 'native' | 'hidden';
  caption?: 'auto' | 'always' | 'hidden';
  phaseInfo?: 'hidden' | 'stage' | 'clock';
  statusInfo?: 'hidden' | 'turns' | 'effects';
  captionX?: number;
  captionY?: number;
  captionSeconds?: number;
  captionPage?: number;
  badgeSize?: number;
  badgesMode?: 'native' | 'focused' | 'symbols' | 'hidden';
}
```

#### `accent`

名字底部的第二种颜色。false 保持纯色。

#### `forecast`

试算当前行动和已选队列。focused 只算选中行，candidates 分别假定选中每个候选。默认关闭。

#### `gainColor`

试算后增加和减少的条纹色。

#### `lockColor`

行动限制标记的颜色。

#### `headings`

页头的列名与状态标记可单独显示或隐藏。

#### `caption`

默认在名称截断或属性受限时补充目标名牌。战斗错误提示不受此项影响。

#### `phaseInfo`

聚焦后的补充行。多阶段情报和状态详情可以分别开放。

#### `captionX`

名牌期望中心、每页停留秒数及行内状态字号。

#### `captionPage`

固定第几页（从 0 开始）。省略则按间隔轮换，可用作单步审阅或自定义翻页。

<a id="player-TargetRow"></a>

### `TargetRow`

来自 `project-ultra/player`

目标列表的实际行和当前光标。

```ts
export interface TargetRow extends BattleView {
  target: TargetReadout;
  button: MenuButton;
  selected: boolean;
}
```

<a id="player-TargetView"></a>

### `TargetView`

来自 `project-ultra/player`

样式合并后的单行，可直接交给 paintTarget 重绘。

```ts
export interface TargetView extends TargetRow {
  style: TargetStyle;
  tpEstimate?: {
      readonly before: number;
      readonly after: number;
      readonly perfect: boolean;
  };
}
```

#### `tpEstimate`

仅在允许试算且能静态计算时提供。前值是结算前总量，后值含本轮已排入的指令与当前候选。

<a id="player-TargetStatView"></a>

### `TargetStatView`

来自 `project-ultra/player`

一栏在逻辑画布上的位置。第一行另带列标题。

```ts
export interface TargetStatView extends TargetView, TargetColumn {
}
```

<a id="player-paintTarget"></a>

### `paintTarget`

来自 `project-ultra/player`

在按钮的实际范围内先分配状态列，再按剩余宽度排版名字和标记。

```ts
export function paintTarget(view: Readonly<TargetView>): void;
```

## [src/player/battle/timing.ts](../src/player/battle/timing.ts)

<a id="player-StrikeStyle"></a>

### `StrikeStyle`

来自 `project-ultra/player`

x、y 为整组判定条左上角，默认每行高 26。goal 是从出口到入口的比例，reverse 水平翻转轨道。

```ts
export interface StrikeStyle extends Pick<Typeface, 'font' | 'size'> {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  goal?: number;
  reverse?: boolean;
  name?: string;
  color?: string;
  empty?: string;
  muted?: string;
  perfect?: string;
  edge?: string;
  hint?: string;
}
```

#### `hint`

单行时的操作提示。空字符串隐藏。

<a id="player-StrikeContext"></a>

### `StrikeContext`

来自 `project-ultra/player`

index 是时间轴的原始行号，row 是可见行号。active 包含同一按键的所有人，ready 同时要求已进入确认窗口。

```ts
export interface StrikeContext {
  battle: Encounter;
  lane: Readonly<StrikeLane>;
  index: number;
  row: number;
  count: number;
  extra: number;
  active: boolean;
  ready: boolean;
  time: number;
}
```

<a id="player-StrikeView"></a>

### `StrikeView`

来自 `project-ultra/player`

不裁切的逻辑像素坐标。perfectWidth 是单侧满伤宽度。time 为战斗的判定时钟，单位秒。

```ts
export interface StrikeView extends StrikeContext {
  c: Ink;
  style: StrikeStyle;
  bounds: Rect;
  center: number;
  name: string;
  color: string;
  entryX: number;
  targetX: number;
  cursorX: number;
  perfectWidth: number;
}
```

<a id="player-paintStrike"></a>

### `paintStrike`

来自 `project-ultra/player`

绘制单行。允许装饰器完全替换，也可重用默认画笔叠加自定义反馈。

```ts
export function paintStrike(view: Readonly<StrikeView>): void;
```

## [src/player/battle/unit-cues.ts](../src/player/battle/unit-cues.ts)

签名中使用的本地类型

```ts
type Side = 'party' | 'enemy';
```

<a id="player-UnitAction"></a>

### `UnitAction`

来自 `project-ultra/player`

每一类通知都带原阵列下标。perform 只指行动者，assist 只指合作成员，marked 指真正将被弹幕瞄准的人。

```ts
export type UnitAction = 'perform' | 'assist' | 'guard' | 'dodge' | 'wound' | 'heal' | 'fall' | 'rise' | 'ward' | 'break' | 'tired' | 'wake' | 'cast' | 'marked';
```

<a id="player-UnitCue"></a>

### `UnitCue`

来自 `project-ultra/player`

同时受到一招影响的多个实例合并为一组。action 来自逐击时标，vitals 来自菜单或弹幕步。

```ts
export interface UnitCue {
  readonly battle: Encounter;
  readonly side: Side;
  readonly indices: readonly number[];
  readonly kind: UnitAction;
  readonly action?: ActionCue;
  readonly vitals?: VitalsChange;
}
```

<a id="player-watchUnitCues"></a>

### `watchUnitCues`

来自 `project-ultra/player`

订阅角色演出。owner 可让这组监听随插件提前销毁。跳过的命中不补播，试算与绘制不发通知。

```ts
export function watchUnitCues(battle: Encounter, receive: (cue: UnitCue) => void, owner?: GameScope): () => void;
```

## [src/player/bubbles.ts](../src/player/bubbles.ts)

<a id="player-BubbleStyle"></a>

### `BubbleStyle`

来自 `project-ultra/player`

逻辑像素。area 可以明确指定整个气泡的可用区域，默认避开队伍和说话者。

```ts
export interface BubbleStyle extends Typeface {
  area?: Partial<Rect>;
  width?: number;
  height?: number;
  maxWidth?: number;
  padding?: number;
  rows?: number;
  balance?: boolean;
  align?: 'left' | 'center' | 'right';
  offset?: Partial<Point>;
  tail?: number;
  background?: string;
  border?: string;
  color?: string;
  draw?: BubblePainter;
}
```

#### `balance`

默认按显式换行分段，均衡页内短段。不会把文字移到另一页。

<a id="player-BubbleTheme"></a>

### `BubbleTheme`

来自 `project-ultra/player`

多种气泡的注册表。按默认值、台词组件名、动态解析结果依次覆盖。

```ts
export interface BubbleTheme {
  base?: BubbleStyle;
  variants?: Readonly<Record<string, BubbleStyle>>;
  resolve?: (battle: Encounter, line: SpeechFrame) => BubbleStyle | undefined;
}
```

<a id="player-BubbleLayout"></a>

### `BubbleLayout`

来自 `project-ultra/player`

排版后再绘制，同一行文字全部显现前不改变换行或气泡尺寸。

```ts
export interface BubbleLayout {
  area: Rect;
  body: Rect;
  tip: Point;
  anchor: Point;
  size: number;
  lineHeight: number;
  padding: number;
  ends: readonly number[];
  pages: readonly (readonly Letter[])[];
}
```

<a id="player-BubbleView"></a>

### `BubbleView`

来自 `project-ultra/player`

给组件的绘图参数。可复用外框、打印文字或两者，也可以完全替换。

```ts
export interface BubbleView extends BubbleLayout {
  battle: Encounter;
  line: SpeechFrame;
  style: BubbleStyle;
  page: number;
  letters: readonly Letter[];
  drawBody: () => void;
  drawText: () => void;
  drawDefault: () => void;
}
```

<a id="player-BubblePainter"></a>

### `BubblePainter`

来自 `project-ultra/player`

自定义组件通过参数访问画布与实时说话者。

```ts
export type BubblePainter = (c: Ink, view: BubbleView) => void;
```

<a id="player-invalidateBubble"></a>

### `invalidateBubble`

来自 `project-ultra/player`

字体或 Canvas 的文字度量变化时失效。只清除此画布。

```ts
export function invalidateBubble(c: Ink): void;
```

<a id="player-layoutBubble"></a>

### `layoutBubble`

来自 `project-ultra/player`

计算气泡及分页。左栏预留队伍可见范围，右端的尖角靠近实际发言者。

```ts
export function layoutBubble(c: Ink, line: SpeechFrame, anchor: Point & {
    clearance?: number;
    dock?: Point & {
        clearance?: number;
    };
}, party: number, foes: number, style?: BubbleStyle): BubbleLayout;
```

<a id="player-prepareSpeech"></a>

### `prepareSpeech`

来自 `project-ultra/player`

宿主在逻辑步前将页界交给打字机，不在绘制时推进战斗。

```ts
export function prepareSpeech(c: Ink, b: Encounter, theme?: BubbleTheme): void;
```

<a id="player-balloon"></a>

### `balloon`

来自 `project-ultra/player`

渲染发言者的气泡组件，不存在发言者时忽略。

```ts
export function balloon(c: Ink, b: Encounter, positions: readonly Point[], theme?: BubbleTheme): void;
```

## [src/player/cache.ts](../src/player/cache.ts)

<a id="player-SpriteCache"></a>

### `SpriteCache`

来自 `project-ultra/player`

有容量上限的像素帧缓存。用离散的姿势、表情和动画帧作键。

缓存命中时仅合成一张透明图。超出容量时重用最久没有访问的画布。
构造时不访问 DOM，首次 draw 时才创建画布。

```ts
export class SpriteCache {
  readonly width: number;
  readonly height: number;
  readonly limit: number;
  constructor(width: number, height: number, limit?: number);
  get size(): number;
  clear(): void;
  draw(target: Ink, key: string | number, x: number, y: number, paint: (c: Ink) => void): void;
}
```

#### `constructor`

预留单帧物理尺寸和最多保留的帧数。

#### `size`

已分配且可复用的画布数。

#### `clear`

替换调色板、外观或资源时使所有旧帧失效。

#### `draw`

在目标画布的 (x,y) 处合成缓存帧。目标变换、透明度、裁剪仍由调用方控制。

- 参数 `paint`　仅在未命中时调用，绘制到独立透明画布的局部坐标。

## [src/player/controls/legend.ts](../src/player/controls/legend.ts)

<a id="player-keyLabel"></a>

### `keyLabel`

来自 `project-ultra/player`

用物理位置生成短提示。返回值为纯文本，可传给排版变量。

```ts
export function keyLabel(code?: string): string;
```

<a id="player-faceLabels"></a>

### `faceLabels`

来自 `project-ultra/player`

按浏览器标准映射的前四键组织字形，顺序为下、右、左、上。

```ts
export function faceLabels(faces: FaceLabels): string;
```

<a id="player-buttonLabel"></a>

### `buttonLabel`

来自 `project-ultra/player`

W3C 标准手柄按键提示。字形只影响外观，不会自动交换确认和取消。

```ts
export function buttonLabel(index?: number, faces?: FaceLabels): string;
```

<a id="player-PlayerControls"></a>

### `PlayerControls`

来自 `project-ultra/player`

玩家偏好安装在优先级 -100。作者临时接管同一个按键后，提示按实际生效的位置更新。

```ts
export class PlayerControls {
  readonly input: Input;
  constructor(input: Input, i18n: I18n);
  get touch(): TouchLayout;
  get scheme(): ControlScheme;
  configure(data: ControlScheme): void;
  label(action: string): string;
  refresh(): void;
  dispose(): void;
}
```

#### `touch`

直接查询本帧触屏布局，不复制整份键位表。

#### `scheme`

玩家偏好的独立快照，不含临时覆盖。

#### `configure`

严格校验整套设置再生效。临时覆盖与其他来源按住的键保持原状。

#### `label`

对应本次操作来源的有效提示。自定义指令也能查询。

#### `refresh`

Player 在逻辑步及绘制前自动刷新。单独使用时应在轮询输入后调用。

#### `dispose`

仅移除自己的输入层与文本层。

## [src/player/controls/panels.ts](../src/player/controls/panels.ts)

签名中使用的本地类型

```ts
type Binding = {
    device: 'keyboard';
    action: KeyAction;
} | {
    device: 'gamepad';
    action: ButtonAction;
};
```

<a id="player-ControlChange"></a>

### `ControlChange`

来自 `project-ultra/player`

改键页通知。只传操作名和来源，不传物理按键。

```ts
export type ControlChange = Binding | {
    device: 'faces' | 'defaults';
} | {
    device: 'touch';
    layout: TouchLayout;
};
```

<a id="player-controlEvents"></a>

### `controlEvents`

来自 `project-ultra/player`

标题页的键位请求和完成事件。请求可以取消，完成时额外携带 remembered。

```ts
export const controlEvents: {
    readonly before: "user:controls/before";
    readonly after: "user:controls/after";
};
```

## [src/player/controls/plate.ts](../src/player/controls/plate.ts)

<a id="player-paintFaceButtons"></a>

### `paintFaceButtons`

来自 `project-ultra/player`

以给定位置为中心，按标准手柄顺序在 66 × 42 内标出四颗面键。

```ts
export function paintFaceButtons(c: Ink, x: number, y: number, faces: FaceLabels, color?: string, font?: string): void;
```

## [src/player/controls/settings.ts](../src/player/controls/settings.ts)

<a id="player-FaceLabels"></a>

### `FaceLabels`

来自 `project-ultra/player`

手柄下、右、左、上四个位置的提示字形。与游戏操作的分配无关。

```ts
export type FaceLabels = 'ABXY' | 'BAYX' | 'symbols';
```

<a id="player-KeyAction"></a>

### `KeyAction`

来自 `project-ultra/player`

键盘可调整的首选位置。

```ts
export type KeyAction = keyof typeof keys;
```

<a id="player-ButtonAction"></a>

### `ButtonAction`

来自 `project-ultra/player`

允许用面键、肩键或扳机操作的常用指令。

```ts
export type ButtonAction = keyof typeof buttons;
```

<a id="player-TouchLayout"></a>

### `TouchLayout`

来自 `project-ultra/player`

屏幕方向控制。与实体手柄的左右摇杆、方向键和按键映射独立。

```ts
export type TouchLayout = 'dpad' | 'joystick';
```

<a id="player-touchLayout"></a>

### `touchLayout`

来自 `project-ultra/player`

兼容没有选择触屏布局的旧记录。损坏的布局字段不影响其余按键。

```ts
export function touchLayout(value: unknown): TouchLayout;
```

<a id="player-ControlScheme"></a>

### `ControlScheme`

来自 `project-ultra/player`

完整键位快照。不包含设备名、文本输入或玩家进度。

```ts
export interface ControlScheme {
  readonly keys: Readonly<Record<KeyAction, string>>;
  readonly buttons: Readonly<Record<ButtonAction, number>>;
  readonly faces: FaceLabels;
  readonly touch?: TouchLayout;
}
```

<a id="player-keyActions"></a>

### `keyActions`

来自 `project-ultra/player`

首选键盘动作，顺序与默认设置页一致。

```ts
export const keyActions: readonly ("up" | "down" | "left" | "right" | "ok" | "back" | "pause" | "menu" | "previous" | "next" | "mute" | "view")[];
```

<a id="player-buttonActions"></a>

### `buttonActions`

来自 `project-ultra/player`

手柄设置页允许交换的操作。

```ts
export const buttonActions: readonly ("ok" | "back" | "menu" | "previous" | "next")[];
```

<a id="player-controlScheme"></a>

### `controlScheme`

来自 `project-ultra/player`

返回独立的默认配置。传入外部数据时验证版本内的全部位置，不接受缺项或重复绑定。

```ts
export function controlScheme(data?: unknown): ControlScheme;
```

<a id="player-assignKey"></a>

### `assignKey`

来自 `project-ultra/player`

改一个键。已占用时互换两个位置，原配置不变。

```ts
export function assignKey(c: ControlScheme, action: KeyAction, code: string): ControlScheme;
```

<a id="player-assignButton"></a>

### `assignButton`

来自 `project-ultra/player`

换到指定的手柄按钮，冲突时保留双方的操作入口。

```ts
export function assignButton(c: ControlScheme, action: ButtonAction, button: number): ControlScheme;
```

<a id="player-controlBindings"></a>

### `controlBindings`

来自 `project-ultra/player`

只向输入设备提交实际改变的位置，不抢占项目和战斗安装的临时键位。

```ts
export function controlBindings(scheme: ControlScheme): InputBindings;
```

## [src/player/controls/touch.ts](../src/player/controls/touch.ts)

签名中使用的本地类型

```ts
type Host = Pick<Player, 'input' | 'controls' | 'signal'>;
```

<a id="player-crossDirection"></a>

### `crossDirection`

来自 `project-ultra/player`

十字键中间三分之一留空。手指沿角落滑过时允许斜向。

```ts
export function crossDirection(x: number, y: number): {
    x: string | undefined;
    y: string | undefined;
};
```

<a id="player-stickDirection"></a>

### `stickDirection`

来自 `project-ultra/player`

以八个等宽扇区表示摇杆方向。径向回差减少手指在中心附近抖动时的误触。

- 参数 `x`　相对中心的水平偏移，单位为摇杆底座半径。
- 参数 `y`　相对中心的垂直偏移，正方向向下。
- 参数 `moving`　前一次采样有移动时，回到更小的半径内才松开。

```ts
export function stickDirection(x: number, y: number, moving?: boolean): {
    x?: undefined;
    y?: undefined;
} | {
    x: string | undefined;
    y: string | undefined;
};
```

<a id="player-bindTouchControls"></a>

### `bindTouchControls`

来自 `project-ultra/player`

安装十字键或摇杆及操作键。随玩家生命周期自动清理。

- 参数 `player`　宿主的输入、玩家设置和卸载信号。
- 参数 `pad`　标有 data-move-pad 的方向区。四个方向按钮须位于该区域内。
- 参数 `buttons`　具有 data-key 的方向键及独立操作键。
- **返回值**　在每帧更新后调用，刷新布局和按压反馈。仅在切换布局时重绑方向区。

```ts
export function bindTouchControls(player: Host, pad: HTMLElement, buttons: Iterable<HTMLElement>): () => void;
```

<a id="player-bindTouchChoice"></a>

### `bindTouchChoice`

来自 `project-ultra/player`

没有标题存档的浏览器宿主可以直接挂接原生选择器。隐私模式仍可在本局切换布局。

- 参数 `player`　当前项目。带标题的成品使用 StoryProfile 管理偏好。
- 参数 `select`　选项值为 dpad 和 joystick 的设置控件。
- 参数 `storageKey`　可选的独立偏好键，编辑器试跑可跨草稿共享。

```ts
export function bindTouchChoice(player: Host & Pick<Player, 'project'>, select: HTMLSelectElement, storageKey?: string): void;
```

## [src/player/costume.ts](../src/player/costume.ts)

<a id="player-Costume"></a>

### `Costume`

来自 `project-ultra/player`

交给贴图前仍可修改的单次绘制请求。slots 和 poses 均按从前到后的顺序选取。

```ts
export interface Costume extends Point {
  slots: string[];
  poses: SpriteRequest[];
  anchor: Point;
  fit: {
      w: number;
      h: number;
  };
  time: number;
}
```

<a id="player-costumeFrame"></a>

### `costumeFrame`

来自 `project-ultra/player`

自动缩放时锚点与可用区域。编辑器、预览和正式游戏取相同参数。

```ts
export function costumeFrame(place: SpriteView['place'] | 'npc' | 'walker'): {
    anchor: {
        x: number;
        y: number;
    };
    fit: {
        w: number;
        h: number;
    };
};
```

<a id="player-walkingPoses"></a>

### `walkingPoses`

来自 `project-ultra/player`

带朝向的动作优先。缺少横向单侧动作时尝试镜像另一侧。每个跟随者都用自己的步行时钟。

```ts
export function walkingPoses(actor: Readonly<Actor>, speaking?: boolean): SpriteRequest[];
```

<a id="player-enemyPoses"></a>

### `enemyPoses`

来自 `project-ultra/player`

每个敌人按自身反应、口型、最近一次发射阶段选动作。状态标签都可独立省略。

```ts
export function enemyPoses(pose: Readonly<EnemyPose>): SpriteRequest[];
```

<a id="player-spriteCostume"></a>

### `spriteCostume`

来自 `project-ultra/player`

独立卡面优先于战斗造型，队员与敌人按稳定身份匹配。每次调用返回新的布局和姿势列表。

```ts
export function spriteCostume(view: SpriteView): Costume;
```

## [src/player/dialogue-layout.ts](../src/player/dialogue-layout.ts)

<a id="player-DialogueStyle"></a>

### `DialogueStyle`

来自 `project-ultra/player`

对话卡片的外观。bounds 按 768 × 432 的逻辑像素给出。

```ts
export interface DialogueStyle extends Typeface {
  bounds?: Partial<Rect>;
  dock?: 'auto' | 'top' | 'bottom';
  portraitSide?: 'left' | 'right';
  avoid?: readonly Readonly<Rect>[];
  focus?: readonly Readonly<Rect>[];
  portraitOverflow?: 'column' | 'face' | 'visible';
  balance?: boolean;
  portraitSize?: number;
  nameSize?: number;
  choiceSize?: number;
  choicesPerRow?: number;
  background?: string;
  border?: string;
  speakerColor?: string;
  selectedColor?: string;
  draw?: (c: Ink, panel: DialoguePanel) => void;
}
```

#### `dock`

显式 y 优先。auto 根据对话对象和队伍的屏幕区域选择。

#### `portraitSide`

更换头像列的位置。文字仍按阅读顺序排列，指针和选项与头像分栏。

#### `avoid`

在上、下方选择遮挡面积较小的一侧。矩形用屏幕像素表示，显式 bounds.y 优先。

#### `focus`

按给定顺序优先避开关键部位，如说话者与主角的脸。空间不足时边距可缩至 6 像素。

#### `portraitOverflow`

column 保留头像周围留白，face 严格裁切，visible 给自定义演出越界绘制。

#### `balance`

均衡每个手动断行内部的短段。默认开启，false 沿用逐行填满。

#### `nameSize`

设为零时隐藏姓名并让正文使用该行。

<a id="player-DialogueTheme"></a>

### `DialogueTheme`

来自 `project-ultra/player`

主题可按角色、剧情节点、语言或场景切换排版。脱离游戏排版时第二个参数可为空。

```ts
export type DialogueTheme = DialogueStyle | ((line: Dialogue, game?: Game) => DialogueStyle | undefined);
```

<a id="player-ChoiceArea"></a>

### `ChoiceArea`

来自 `project-ultra/player`

按钮及翻页控件共享的可点击区域。index 是选择目标。

```ts
export interface ChoiceArea extends Rect {
  index: number;
  action: 'choice' | 'previous' | 'next';
}
```

<a id="player-DialoguePanel"></a>

### `DialoguePanel`

来自 `project-ultra/player`

传给自定义绘制器的当前页快照。drawDefault 可在底图或覆盖物之间调用。

```ts
export interface DialoguePanel {
  line: Dialogue;
  time: number;
  layout: DialogueLayout;
  letters: readonly Letter[];
  shown: number;
  page: number;
  pages: number;
  complete: boolean;
  drawDefault: () => void;
}
```

<a id="player-DialogueLayout"></a>

### `DialogueLayout`

来自 `project-ultra/player`

已为头像、姓名、正文和翻页条分配独立空间的布局。

```ts
export interface DialogueLayout {
  bounds: Rect;
  face?: Rect;
  portraitClip?: Rect;
  left: number;
  right: number;
  nameY: number;
  nameSize: number;
  body: Rect;
  size: number;
  rows: number;
  lineHeight: number;
  choiceSize: number;
  buttons: ChoiceArea[];
}
```

<a id="player-layoutDialogue"></a>

### `layoutDialogue`

来自 `project-ultra/player`

为对话、肖像和选择行分配空间，触摸命中与实际画面共享结果。

```ts
export function layoutDialogue(line: Dialogue, hasFace: boolean, style?: DialogueStyle): DialogueLayout;
```

## [src/player/dialogue.ts](../src/player/dialogue.ts)

<a id="player-Portrait"></a>

### `Portrait`

来自 `project-ultra/player`

头像绘制函数。原点在 88×88 区域中心。

```ts
export type Portrait = (c: Ink, key: string, time: number, speaking: boolean, expression?: string) => void;
```

<a id="player-DialogueBox"></a>

### `DialogueBox`

来自 `project-ultra/player`

管理分页、逐字声线和快进。只在最后一页播放完毕后向剧情层发送确认。

```ts
export class DialogueBox {
  reset(): void;
  invalidate(): void;
  layout(c: Ink, d: Dialogue, portrait?: Portrait, theme?: DialogueTheme, game?: Game): void;
  get geometry(): DialogueLayout | undefined;
  advance(dt: number, pressed: ReadonlySet<string>, held: ReadonlySet<string>): boolean;
  get complete(): boolean;
  pickTarget(x: number, y: number): import("./dialogue-layout.ts").ChoiceArea | undefined;
  pick(x: number, y: number, _d: Dialogue): number | undefined;
  draw(c: Ink, d: Dialogue, t: number, portrait?: Portrait): void;
}
```

#### `reset`

离开对话或读档时清空播放进度。

#### `invalidate`

清除字宽缓存。异步字体加载后由宿主调用。

#### `layout`

逐字换行。选项翻页不重置正文，字体变化时保留已经读到的位置。

#### `geometry`

当前布局，适用于无障碍层或独立指针输入。

#### `advance`

返回 true 表示按键用于翻页或快进。

#### `complete`

只有当前台词最后一页显字完毕后才能提交分支。

#### `pickTarget`

返回命中的控件。隐藏的选项、头像和留白都不可点击。

#### `pick`

兼容只需要目标下标的宿主。

#### `draw`

绘制姓名、头像、彩色文字与分支。主题可以包裹或完全替换绘制。

## [src/player/director.ts](../src/player/director.ts)

<a id="player-ArtSignal"></a>

### `ArtSignal`

来自 `project-ultra/player`

标记对应的一个操作。接收方自行决定解释哪些名称。

```ts
export interface ArtSignal extends Marker {
  input: string;
  signal: string;
  slot: string;
  track: PoseTrack<SpriteAxis>;
}
```

<a id="player-DirectorOptions"></a>

### `DirectorOptions`

来自 `project-ultra/player`

每个游戏、房间或临时活动可使用自己的时域和消息解释器。

```ts
export interface DirectorOptions {
  id: string;
  phases?: readonly SimulationPhase[];
  priority?: number;
  when?: SpriteTrackOptions['when'];
  output?: (event: Readonly<ArtSignal>) => void;
}
```

<a id="player-SpriteDirector"></a>

### `SpriteDirector`

来自 `project-ultra/player`

一组受作用域约束的角色演出。一次输入可启动多个位置。对同一位置再次触发时，只有获准的新动作才接替原动作。

与 applyArt 相互独立。没有活动演出时不安装图层。播放结束后恢复通常的动作采样。

```ts
export class SpriteDirector {
  readonly scope: GameScope;
  constructor(owner: GameScope, art: ArtBook, options: DirectorOptions);
  at(slot: string): PoseTrack<SpriteAxis> | undefined;
  stance(slot: string): string | undefined;
  setStance(slot: string, tag: string | null): boolean;
  adapt(pick: Costume): void;
  stop(slot?: string): void;
  listens(input: string): boolean;
  fire(input: string, targets?: readonly string[]): number;
  step(dt: number): void;
}
```

#### `at`

可在播放中插入变换、改速、替换片段和排队。

#### `stance`

常态不占用播放轨。动画自然结束或被其他动作打断后仍然保留，直到主动恢复或离场。

#### `setStance`

按使用位置切换常态标签。传 null 恢复默认。未绑定、已释放或标签不存在时返回 false。

#### `adapt`

在 applyArt 的 plan 阶段调用。常态名为 dusk 时先找 dusk.hurt、再找 hurt。普通待机用 dusk。

#### `stop`

只撤销指定位置。没有参数时释放所有活动演出，之后仍可重新触发。

#### `listens`

是否有使用这个名字的动作或提前结束条件。适合在构造大量目标列表之前检查。

#### `fire`

把输入转发给指定目标或全组。返回实际启动的动作数。

#### `step`

未配置 phases 时显式推进。回调中新启动的其他轨道从下一步开始，避免重复消费这一帧的时间。

## [src/player/effects/local-pose.ts](../src/player/effects/local-pose.ts)

<a id="player-LocalPose"></a>

### `LocalPose`

来自 `project-ultra/player`

围绕相对脚底的轴心缩放、顺时针旋转，再平移。角度为弧度，偏移为地图像素。

```ts
export interface LocalPose {
  dx?: number;
  dy?: number;
  pivotX?: number;
  pivotY?: number;
  scaleX?: number;
  scaleY?: number;
  angle?: number;
}
```

<a id="player-FieldEffects"></a>

### `FieldEffects`

来自 `project-ultra/player`

单个地图角色或道具的局部变换和标记。作用于绘制，不改动占地或交互位置。

```ts
export interface FieldEffects {
  pose?: Readonly<LocalPose>;
  marks?: readonly Readonly<ActorMark>[];
}
```

#### `marks`

一个角色可以同时显示多种图形，也可以只播放动作。

<a id="player-localMatrix"></a>

### `localMatrix`

来自 `project-ultra/player`

画布与画幅计算共用同一个仿射变换。默认围绕脚底，透视投影前可由作者单独更改轴心。

```ts
export function localMatrix(pose: Readonly<LocalPose>, x?: number, y?: number): [
    number,
    number,
    number,
    number,
    number,
    number
];
```

<a id="player-actorBounds"></a>

### `actorBounds`

来自 `project-ultra/player`

只为当前正在演出的对象扩展投影裁片。原点、脚底深度与其他角色的缓存保持不变。

```ts
export function actorBounds(box: Rect, { pose, marks }: FieldEffects): Rect;
```

## [src/player/effects/marks.ts](../src/player/effects/marks.ts)

<a id="player-ActorMark"></a>

### `ActorMark`

来自 `project-ultra/player`

以未变换的脚底为原点、相对于画面向右和向下定位。跟随角色偏移，图形始终正立。

```ts
export interface ActorMark {
  id: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  progress?: number;
  color?: string;
  alpha?: number;
}
```

#### `x`

默认居中放在脚底上方 78 px。

#### `width`

居中画幅，默认 36 × 36。包含弹出与收回的留白。

#### `progress`

0 至 1，省略时使用静态姿势。

<a id="player-ActorMarkView"></a>

### `ActorMarkView`

来自 `project-ultra/player`

当前演员、单个标记和变换前的局部图形区域。box 坐标使用地图像素。

```ts
export interface ActorMarkView {
  c: Ink;
  who: DepthContext;
  mark: Readonly<ActorMark>;
  box: Rect;
}
```

<a id="player-ActorIcon"></a>

### `ActorIcon`

来自 `project-ultra/player`

可交给默认画笔的图形名。自定义画笔仍可声明其他字符串 ID。

```ts
export type ActorIcon = keyof typeof icons;
```

<a id="player-actorIcons"></a>

### `actorIcons`

来自 `project-ultra/player`

默认图形名列表，供创作工具生成选项和校验输入。

```ts
export const actorIcons: readonly ("notice" | "note" | "doubt" | "heart" | "temper" | "sweat" | "dots" | "glint" | "idea" | "rest" | "cloud" | "smile")[];
```

<a id="player-actorMarkBox"></a>

### `actorMarkBox`

来自 `project-ultra/player`

根据脚底位置、标记偏移和画幅求出取整后的矩形。用于平面绘制和投影裁剪。

```ts
export function actorMarkBox(mark: Readonly<ActorMark>, x: number, y: number): Rect;
```

<a id="player-paintActorMark"></a>

### `paintActorMark`

来自 `project-ultra/player`

绘制一个带暗描边、反光与入场动作的像素图标。未注册名称交给作者的画笔。

```ts
export function paintActorMark({ c, mark, box }: Readonly<ActorMarkView>): void;
```

## [src/player/effects/particles.ts](../src/player/effects/particles.ts)

<a id="player-ParticlePainter"></a>

### `ParticlePainter`

来自 `project-ultra/player`

返回 true 接管本粒子。progress 从 0 增至 1。

```ts
export type ParticlePainter<T = unknown> = (c: Ink, p: Readonly<Particle<T>>, progress: number) => boolean;
```

<a id="player-drawParticles"></a>

### `drawParticles`

来自 `project-ultra/player`

默认支持 point、star、streak，像素取整，不调用脚本的 update。

```ts
export function drawParticles<T>(c: Ink, field: Particles<T>, paint?: ParticlePainter<T>): void;
```

## [src/player/effects/windup.ts](../src/player/effects/windup.ts)

<a id="player-ActionPose"></a>

### `ActionPose`

来自 `project-ultra/player`

当前队员行动的局部时间。age 负值表示尚未命中。frame 从蓄力到复位取 0 至 5。

```ts
export interface ActionPose {
  result: ActionResult;
  age: number;
  progress: number;
  reach: number;
  frame: number;
}
```

<a id="player-actionPose"></a>

### `actionPose`

来自 `project-ultra/player`

只读采样一条正在进行的行动。命中点取进度 1，收势结束为 2。

```ts
export function actionPose(b: Encounter): ActionPose | undefined;
```

## [src/player/extensions.ts](../src/player/extensions.ts)

<a id="player-Extensions"></a>

### `Extensions`

来自 `project-ultra/player`

同一份扩展在每个场景宿主中分别 setup，不共享作用域、进度或计时器。

```ts
export class Extensions {
  forStory(setup: (game: Game, scope: GameScope) => void): () => void;
  forRole(role: GameRole, setup: (game: Game, scope: GameScope) => void): () => void;
  get ids(): string[];
  snapshot(): readonly Plugin[];
  get size(): number;
  install(...plugins: Plugin[]): string[];
  uninstall(id: string, cascade?: boolean): boolean;
}
```

#### `forStory`

给当前和重开后的正式剧情绑定宿主服务。练习与地图试跑隔离。

#### `forRole`

给指定用途的实例绑定服务。会立即接入已存在的实例，重开时在创建遭遇之前重绑。

- 参数 `role`　只绑定相同用途的游戏。独立 WaveRun 自有回放沙盒，不纳入播放器的宿主。
- **返回值**　解除全部现有和未来绑定的函数。

#### `ids`

仅列出通过此接口安装的扩展，项目内置插件由项目作者管理。

#### `snapshot`

为独立录像锁定当前已加载的本地扩展列表。

#### `install`

批量安装，先解析依赖。任一实例安装失败会卸载本次注册并恢复各实例的脚本记忆和事件随机流。

#### `uninstall`

只有在没有依赖方时才卸载。cascade 允许递归移除本次会话安装的其他扩展。

## [src/player/frames.ts](../src/player/frames.ts)

<a id="player-FrameSource"></a>

### `FrameSource`

来自 `project-ultra/player`

name 是原文件名，用于自然排序。src 是通过 TypeScript 导入的 PNG 数据 URL。

```ts
export type FrameSource = Readonly<{
    name: string;
    src: string;
}>;
```

<a id="player-FramesOptions"></a>

### `FramesOptions`

来自 `project-ultra/player`

动画配置。默认每秒 8 帧，循环播放，锚点在每张图的底部中央。

```ts
export interface FramesOptions {
  fps?: number;
  loop?: boolean;
  anchor?: Readonly<{
      x: number;
      y: number;
  }>;
}
```

#### `anchor`

锚点占各帧原始尺寸的比例，左上角为 (0,0)，右下角为 (1,1)。

<a id="player-Frames"></a>

### `Frames`

来自 `project-ultra/player`

可共享的动画资源。同一序列的多个实例分别传入自己的播放时间。

- **示例**　```ts
import idle2 from './idle_2.png'
import idle10 from './idle_10.png'
const idle = await Frames.load([
  { name: 'idle_10.png', src: idle10 },
  { name: 'idle_2.png', src: idle2 },
], { fps: 6, anchor: { x: 0.5, y: 1 } })
idle.draw(ctx, 128, 96, seconds, 2)
```

```ts
export class Frames {
  readonly length: number;
  readonly fps: number;
  readonly duration: number;
  readonly loop: boolean;
  readonly anchor: Readonly<{
      x: number;
      y: number;
  }>;
  static load(sources: readonly FrameSource[], options?: FramesOptions): Promise<Frames>;
  indexAt(seconds: number): number;
  draw(c: CanvasRenderingContext2D, x: number, y: number, seconds: number, scale?: number): void;
}
```

#### `length`

帧数。

#### `fps`

每秒播放帧数。

#### `duration`

播放一遍所需秒数。

#### `loop`

是否在播放完毕后回到第一帧。

#### `anchor`

每帧的归一化定位点。

#### `load`

按文件名自然排序后并行解码，idle_2.png 排在 idle_10.png 前面。

- 参数 `sources`　带有文件名的嵌入式 PNG 序列。不会修改调用方的数组。
- 参数 `options`　帧率、循环模式和锚点。
- **返回值**　全部帧解码成功后返回可绘制的资源。
- **异常**　Error 配置错误、非 PNG 数据 URL 或解码失败时拒绝加载。

#### `indexAt`

计算当前帧序号。从 0 开始，负时间停在首帧，非循环动画结束后停在末帧。

- 参数 `seconds`　该实例的播放时间，单位为秒。

#### `draw`

按各帧自己的尺寸定位锚点，用最近邻采样绘制并恢复原有画布状态。

- 参数 `c`　目标画布。
- 参数 `x`　锚点横坐标。
- 参数 `y`　锚点纵坐标。
- 参数 `seconds`　该实例的播放时间，单位为秒。
- 参数 `scale`　显示倍率，默认 1。

## [src/player/geometry.ts](../src/player/geometry.ts)

<a id="player-drawFieldGeometry"></a>

### `drawFieldGeometry`

来自 `project-ultra/player`

显示实际巡逻视野、接触圈、脚底、队列足迹、通道和剧情触发区。

```ts
export function drawFieldGeometry(c: Ink, w: World, camera?: Point): void;
```

<a id="player-drawMenuGeometry"></a>

### `drawMenuGeometry`

来自 `project-ultra/player`

指令按钮与心形光标判定半径。黄色表示预警，红色表示可造成伤害。

```ts
export function drawMenuGeometry(c: Ink, b: Encounter): void;
```

## [src/player/guide/contents.ts](../src/player/guide/contents.ts)

<a id="player-GuideEntry"></a>

### `GuideEntry`

来自 `project-ultra/player`

每条的正文按实际字体换行，超过一页的条目继续显示标题。

```ts
export interface GuideEntry {
  id: string;
  label: string;
  value: string;
  color?: string;
  meter?: Readonly<TargetMeter>;
}
```

#### `meter`

可选仪表。只使用已经应用样式和可见性规则的目标栏。

<a id="player-GuideCard"></a>

### `GuideCard`

来自 `project-ultra/player`

目标查看页的标题、类别和有序条目。自定义内容在排版与分页前提供。

```ts
export interface GuideCard {
  title: string;
  tag: string;
  rows: readonly GuideEntry[];
}
```

<a id="player-targetGuideCard"></a>

### `targetGuideCard`

来自 `project-ultra/player`

对名称、状态、阶段与试算只取样式公开的部分。不执行行动和敌人的反应脚本。

```ts
export function targetGuideCard(v: Readonly<TargetView>): GuideCard;
```

## [src/player/guide/inspect.ts](../src/player/guide/inspect.ts)

<a id="player-GuideOptions"></a>

### `GuideOptions`

来自 `project-ultra/player`

内容与布局分开。按钮可以只保留快捷键。内容回调只处理显示数据，剧情响应监听 menu:inspect。

```ts
export interface GuideOptions extends Typeface {
  button?: Text | false;
  sound?: ((cue: Cue) => void) | false;
  describe?: (v: Readonly<TargetView>, card: GuideCard) => GuideCard;
  plan?: (v: Readonly<TargetView>, card: GuideCard, face: Typeface) => GuideLayout;
}
```

<a id="player-openTargetGuide"></a>

### `openTargetGuide`

来自 `project-ultra/player`

为本场战斗当前目标打开详情。手动绘制时先调 drawBattle 再调 drawActivity。

```ts
export function openTargetGuide(b: Encounter, options?: GuideOptions, owner?: GameScope): import("../../engine/index.ts").Activity | undefined;
```

<a id="player-targetGuide"></a>

### `targetGuide`

来自 `project-ultra/player`

在此场战斗中安装可撤销的查看键。普通监听器先处理请求，可取消或自行打开另一活动。

```ts
export function targetGuide(b: Encounter, options?: GuideOptions, owner?: GameScope): () => void;
```

## [src/player/guide/paint.ts](../src/player/guide/paint.ts)

<a id="player-GuideView"></a>

### `GuideView`

来自 `project-ultra/player`

目标详情绘制层收到的完整视图。page 从零开始，索引 layout.pages 中的当前页。

```ts
export interface GuideView extends TargetView {
  card: GuideCard;
  layout: GuideLayout;
  face: Typeface;
  page: number;
}
```

<a id="player-paintGuide"></a>

### `paintGuide`

来自 `project-ultra/player`

以实际画面里的当前目标为基础，沿用主题字体、文字颜色和属性预览。

```ts
export function paintGuide(v: Readonly<GuideView>): void;
```

## [src/player/guide/plan.ts](../src/player/guide/plan.ts)

<a id="player-GuideRow"></a>

### `GuideRow`

来自 `project-ultra/player`

单行排版结果。continuation 标记同一条目的后续行。

```ts
export interface GuideRow extends GuideEntry {
  continuation?: boolean;
}
```

<a id="player-GuideLayout"></a>

### `GuideLayout`

来自 `project-ultra/player`

目标详情的面板、翻页和关闭按钮命中区，以及按实际字体测量的分页结果。

```ts
export interface GuideLayout {
  panel: Rect;
  previous: Rect;
  next: Rect;
  close: Rect;
  size: number;
  rowHeight: number;
  pages: readonly (readonly GuideRow[])[];
}
```

<a id="player-guideLayout"></a>

### `guideLayout`

来自 `project-ultra/player`

正文按字素与单词分行，按绘制时的可用宽度测量。

```ts
export function guideLayout(c: Ink, card: GuideCard, options?: Typeface): GuideLayout;
```

<a id="player-guideHit"></a>

### `guideHit`

来自 `project-ultra/player`

只有当前存在的按钮可点击，不会把点在行上的操作交给后方命令。

```ts
export function guideHit(layout: GuideLayout, p: Point): "previous" | "next" | "close" | undefined;
```

## [src/player/hosted.ts](../src/player/hosted.ts)

<a id="player-PlayDecision"></a>

### `PlayDecision`

来自 `project-ultra/player`

允许时须提供有限的有效期。单位为毫秒，从请求开始算。

```ts
export type PlayDecision = {
    allow: true;
    validForMs: number;
} | {
    allow: false;
};
```

<a id="player-SessionStatus"></a>

### `SessionStatus`

来自 `project-ultra/player`

拒绝、过期和无法取得结果分别处理。closed 不可重新启动。

```ts
export type SessionStatus = 'idle' | 'checking' | 'active' | 'denied' | 'expired' | 'unavailable' | 'closed';
```

<a id="player-HostedClient"></a>

### `HostedClient`

来自 `project-ultra/player`

只要求会话能够独立暂停并卸载。Player 满足这个接口。

```ts
export interface HostedClient {
  readonly signal: AbortSignal;
  suspend(owner: string): () => void;
  dispose(): void;
}
```

<a id="player-SessionHost"></a>

### `SessionHost`

来自 `project-ultra/player`

页面只拿到放行结论与有效期。协议转换、网络访问和凭据均留在宿主。

```ts
export interface SessionHost {
  check(signal: AbortSignal): Promise<PlayDecision>;
  start(): HostedClient;
  timeoutMs?: number;
}
```

#### `check`

重试、超时、撤销和关闭时收到取消信号。服务端应同时限制敏感操作。

#### `start`

第一次放行时才创建并启动播放器。启动失败应清理创建到一半的对象。

#### `timeoutMs`

单次请求上限，默认 15 秒。超时继续保持暂停，直到主动重试。

<a id="player-HostedSession"></a>

### `HostedSession`

来自 `project-ultra/player`

为需要外部准入的网页管理一个播放器。默认不联网，不创建游戏。状态变动会发出 change。

续期、手动撤销或账号切换立即收回旧结论。只接受最新请求的结果，失败不沿用过期结论。
这是页面生命周期控制，无法代替服务端认证、付费校验或防沉迷系统。独立离线游戏无需使用。

```ts
export class HostedSession extends EventTarget {
  constructor(host: SessionHost);
  get status(): SessionStatus;
  revoke(): void;
  check(): void;
  dispose(): void;
}
```

#### `status`

仅公开当前阶段。将状态映射到宿主自己的本地化界面。

#### `revoke`

收到外部暂停或会话撤销时立即锁住。保持当前游戏对象，下一次明确放行才能恢复。

#### `check`

由宿主在进入页面、重试或续期时调用。并发时最后一次生效。

请求期间暂停已启动的实例。不长期保存服务返回内容或报错正文。

#### `dispose`

退出账号或移除页面时卸载播放器，终止计时与请求。迟到的结果不能重开。

## [src/player/index.ts](../src/player/index.ts)

<a id="player-Mode"></a>

### `Mode`

来自 `project-ultra/player`

story 和独立测试的状态互不覆盖。

```ts
export type Mode = 'world' | 'battle' | 'practice';
```

<a id="player-Player"></a>

### `Player`

来自 `project-ultra/player`

实例化后调用 start 启动；组件卸载时调用 dispose。

```ts
export class Player {
  readonly extensions: Extensions;
  readonly input: Input;
  readonly canvas: HTMLCanvasElement;
  readonly skin: Theme;
  get story(): StoryUI;
  readonly i18n: I18n;
  readonly controls: PlayerControls;
  readonly project: Project;
  game: Game;
  mode: Mode;
  get paused(): boolean;
  set paused(value: boolean);
  get suspended(): boolean;
  get suspensions(): readonly string[];
  suspend(owner: string, until?: AbortSignal): () => void;
  pauseOverlay: boolean;
  get frames(): number;
  get speed(): number;
  set speed(value: number);
  sound: boolean;
  get activity(): import("../engine/index.ts").Activity | undefined;
  get stage(): "detail" | "slot" | "practice" | "dialogue" | "scene" | "activity" | `user:${string}` | "target" | "gear" | "command" | "branch" | "timing" | "log" | "speech" | "wave" | "won" | "lost" | "escaped" | "bag" | "buy" | "sell" | "shop" | "recruits" | "map";
  get failure(): Readonly<Incident> | undefined;
  get signal(): AbortSignal;
  constructor(canvas: HTMLCanvasElement, project: Project, skin: Theme, encounterId?: string);
  get encounterId(): string;
  selectEncounter(id: string): void;
  restore(data: unknown): boolean;
  get battle(): Encounter | undefined;
  get waveIndex(): number;
  get waveRun(): WaveRun | undefined;
  runWave(run: WaveRun, paused?: boolean): void;
  get arena(): import("../engine/arena.ts").Arena | undefined;
  selectWave(index: number): void;
  stepFrame(keys?: readonly string[]): void;
  get testing(): boolean;
  playtest(id: string): boolean;
  endPlaytest(): boolean;
  switchMode(mode: Mode): void;
  reset(): void;
  pauseAfterFrame(): void;
  pause(value: boolean): void;
  draw(): void;
  start(afterDraw?: (p: Player) => void): void;
  dispose(): void;
}
```

#### `story`

当前剧情的对话、物品栏和演出控制器。

#### `controls`

共享于各模式的玩家键位及界面提示，重开剧情不重置。

#### `paused`

手动暂停、后台暂停与宿主占用合并后的状态。直接赋值等同于调用 pause。

#### `suspended`

当前由宿主占用时，输入、单步与恢复按钮均不能推进剧情。

#### `suspensions`

按请求顺序列出占用来源。同名来源分别归还。

#### `suspend`

外部窗口、平台或扩展可独立暂停播放器。已开始的逻辑帧执行完毕，后续帧不补跑。

- 参数 `owner`　供调试的来源名，不写入存档。勿使用账号等个人数据。
- 参数 `until`　可选的取消信号。例如关闭弹窗的 AbortController.signal。
- **返回值**　归还此次占用的函数。可交给插件的 scope.own 自动归还。

#### `pauseOverlay`

暂停时是否盖住画面。逐帧检查时可设为 false。

#### `frames`

已执行的逻辑帧总数，不包括暂停帧。

#### `speed`

调整每秒运行的逻辑帧数，不改变单帧碰撞步长。

#### `activity`

当前显示实例的临时活动。回放使用单独的确定性输入。

#### `stage`

当前接收输入的界面。临时活动优先于战斗，分镜优先于对白。读取时不会生成选项。

#### `failure`

当前运行循环暂停的异常。恢复播放或单步调试会重试，历史记录仍留在相应实例的诊断中。

#### `signal`

播放器卸载时通知工作台和宿主释放各自拥有的内容。

#### `constructor`

创建单页运行器，默认进入地图。

- 参数 `canvas`　画布由运行器设置为 768 × 432。
- 参数 `project`　项目数据。
- 参数 `skin`　自定义绘图钩子。
- 参数 `encounterId`　可选，指定测试战斗与训练波次。

#### `encounterId`

当前用于战斗测试的遭遇。

#### `selectEncounter`

以新遭遇替换独立战斗和练习，保留剧情存档。

#### `restore`

清除瞬态 UI 后恢复进度，读档失败不会重置。

#### `battle`

获取当前展示的战斗，非战斗画面返回 undefined。

#### `waveIndex`

训练波次索引，首波为零。

#### `waveRun`

当前的独立训练录制或回放。切换至普通波次时清除。

#### `runWave`

运行独立的波次录制或回放，不改写剧情进度与存档。同一遭遇可在不重置战斗的情况下反复定位。

- 参数 `paused`　进入时是否停在给定的帧。在练习中拖动进度条时不会播放切换声。

#### `arena`

当前正在显示的战场。练习模式结束后保留最后一帧。

#### `selectWave`

精确打开独立练习中的指定波次。编号从 0 开始，不推进剧情。

#### `stepFrame`

暂停并推进一帧，可选按键仅参与这一帧。

#### `testing`

正在地图试跑时，宿主应禁用覆盖正式存档的操作。

#### `playtest`

按当前剧情资源创建临时副本，进入指定房间的出生点。重复跳转沿用试跑进度。

正式剧情的战斗、对话光标和动画都留在原对象，不从存档重建。

#### `endPlaytest`

丢弃试跑副本并继续原剧情。没有试跑时不影响当前模式。

#### `switchMode`

切换模式，后台的场景暂停推进。

#### `reset`

仅重开当前模式，不清除本地存档。

#### `pauseAfterFrame`

在事件回调中请求断点。完整处理本逻辑帧的输入和结算后、下一帧开始前暂停。

#### `pause`

设置手动暂停并清空按键。显式恢复撤销未到达的断点，保留其他宿主持有的暂停。

#### `draw`

立即重绘当前状态，不推进逻辑帧、不读取按键。可在调用 start 前绘制静态预览。

#### `start`

使用固定逻辑步长运行；切换标签页后不追赶长时间积压的帧。

#### `dispose`

停止更新并移除指针和键盘监听器。

## [src/player/inventory-cards.ts](../src/player/inventory-cards.ts)

<a id="player-InventoryCardStyle"></a>

### `InventoryCardStyle`

来自 `project-ultra/player`

队员卡的位置及文字。缩放、换色和点击区域共用同一份数据。

```ts
export interface InventoryCardStyle {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
  name: string;
}
```

<a id="player-InventoryCardContext"></a>

### `InventoryCardContext`

来自 `project-ultra/player`

单张卡的当前页面、队友下标和高亮状态。first 是当前页第一名成员。

```ts
export interface InventoryCardContext {
  game: Game;
  page: PanelPage;
  index: number;
  first: number;
  focused: boolean;
}
```

<a id="player-InventoryCard"></a>

### `InventoryCard`

来自 `project-ultra/player`

可交给自定义画笔的队员卡。

```ts
export interface InventoryCard extends InventoryCardContext {
  style: InventoryCardStyle;
}
```

<a id="player-inventoryCards"></a>

### `inventoryCards`

来自 `project-ultra/player`

指针和绘制都调用这里。装备与道具目标自动翻到关联队友所在的页。

```ts
export function inventoryCards(game: Game, page: PanelPage, focus?: number, browse?: number): InventoryCard[];
```

<a id="player-paintInventoryCard"></a>

### `paintInventoryCard`

来自 `project-ultra/player`

默认队员面板，可从自定义画笔单独调用。

```ts
export function paintInventoryCard(c: Ink, card: InventoryCard, skin: Skin, t: number): void;
```

<a id="player-InventoryCardView"></a>

### `InventoryCardView`

来自 `project-ultra/player`

独立装饰、隐藏或替换一张地图队员卡。

```ts
export type InventoryCardView = InventoryCard & {
    c: Ink;
    skin: Skin;
    time: number;
};
```

## [src/player/languages.ts](../src/player/languages.ts)

<a id="player-populateLanguages"></a>

### `populateLanguages`

来自 `project-ultra/player`

根据已注册的语言包重建浏览器选择器，保留原有的自定义语种名称。

- 参数 `field`　宿主的下拉选择器，可预先提供简短的显示名。
- 参数 `tr`　当前游戏的词典。
- 参数 `preferred`　首选标记，一般来自查询参数或上次偏好。
- 参数 `available`　只显示这些语言，默认提供全部已注册语言。
- **返回值**　已选中的规范标记。由宿主调用 tr.use 并刷新自己的界面。

```ts
export function populateLanguages(field: HTMLSelectElement, tr: I18n, preferred?: string | null, available?: readonly string[]): string;
```

## [src/player/layers.ts](../src/player/layers.ts)

<a id="player-Painter"></a>

### `Painter`

来自 `project-ultra/player`

调用 next() 绘制下一层。可以在前后绘制、设置变换，或省略 next 完全接管。

```ts
export type Painter<T> = (view: Readonly<T>, next: () => void) => void;
```

<a id="player-PaintLayer"></a>

### `PaintLayer`

来自 `project-ultra/player`

一类可装饰的绘图组件。注册按事件总线实例隔离，作用域释放时撤销。

```ts
export class PaintLayer<T extends {
    c: Ink;
}> {
  readonly name: string;
  constructor(name: string);
  wrap(scope: GameScope, paint: Painter<T>, priority?: number): Cancel;
  active(events: GameBus): boolean;
  sole(scope: GameScope): boolean;
  draw(events: GameBus, view: T, base: () => void): void;
}
```

#### `wrap`

高优先级在最外层，同优先级先注册的在外层。

#### `active`

大量弹体走批绘时可据此避免构造每个视图。

#### `sole`

指定作用域是此画层的唯一画笔。叠加插件或轨道时会立刻失效。

#### `draw`

在当前画布栈上绘制。失效的自定义层自动注销，默认内容最多补画一次。

<a id="player-WorldView"></a>

### `WorldView`

来自 `project-ultra/player`

宿主地图视图。底图、过场、对白、物品栏和角色使用同一个游戏实例。

```ts
export type WorldView = {
    c: Ink;
    game: Game;
    time: number;
};
```

<a id="player-ProjectedView"></a>

### `ProjectedView`

来自 `project-ultra/player`

同一帧的地图投影。地板使用地图坐标，远景使用屏幕坐标。

```ts
export type ProjectedView = WorldView & {
    camera: Projection;
    view: WorldCamera;
};
```

<a id="player-ReliefView"></a>

### `ReliefView`

来自 `project-ultra/player`

在墙体和几何阶段用 stage 画三维对象。floor 是已捕获的地面纹理。

```ts
export type ReliefView = ProjectedView & {
    stage: PixelStage;
    floor: PixelTexture;
};
```

<a id="player-BattleView"></a>

### `BattleView`

来自 `project-ultra/player`

战斗视图。time 只供表现使用，逻辑时刻请读 battle.elapsed 或 arena.time。

```ts
export type BattleView = {
    c: Ink;
    battle: Encounter;
    time: number;
};
```

<a id="player-BoardView"></a>

### `BoardView`

来自 `project-ultra/player`

弹幕局部空间。frame 在旋转之前，其余层已应用当前旋转。

```ts
export type BoardView = {
    c: Ink;
    arena: Arena;
    time: number;
};
```

<a id="player-SpriteView"></a>

### `SpriteView`

来自 `project-ultra/player`

原画层。替换贴图时保留受击位移、阴影、护盾、命中闪光和文字。

队员 x/y 为脚底，portrait 和 enemy 的原点在图形中心。trail 是出招残影。
card 和 bag 已裁切到各自面板的安全区域，适合单独指定头像。

```ts
export type SpriteView = Point & ((BattleView & {
    place: 'party' | 'trail' | 'card';
    index: number;
    pose: PartyPose;
    action?: ActionPose;
}) | (BattleView & {
    place: 'enemy';
    index: number;
    pose: EnemyPose;
}) | (WorldView & {
    place: 'bag';
    index: number;
    pose: PartyPose;
}) | (WorldView & {
    place: 'portrait';
    key: string;
    line: Dialogue;
    speaking: boolean;
    expression?: string;
}));
```

<a id="player-layers"></a>

### `layers`

来自 `project-ultra/player`

默认渲染器的可替换组件。world 和 battle 包住完整画面，npc、walker 位于地图相机内，enemy 位于局部原点。

<details>
<summary>展开完整声明</summary>

```ts
export const layers: {
    title: PaintLayer<TitleView>;
    titleArt: PaintLayer<TitleView>;
    titleRow: PaintLayer<TitleRowView>;
    actorMark: PaintLayer<ActorMarkView>;
    sceneTrack: PaintLayer<SceneTrackView>;
    world: PaintLayer<WorldView>;
    map: PaintLayer<WorldView>;
    horizon: PaintLayer<ProjectedView>;
    terrain: PaintLayer<ProjectedView>;
    relief: PaintLayer<ReliefView>;
    viewSwitch: PaintLayer<ViewSwitchPanel>;
    sprite: PaintLayer<SpriteView>;
    npc: PaintLayer<WorldView & {
        npc: NPC;
    }>;
    walker: PaintLayer<WorldView & {
        actor: Actor;
        index: number;
    }>;
    scene: PaintLayer<WorldView>;
    dialogue: PaintLayer<WorldView & {
        line: Dialogue;
    }>;
    inventory: PaintLayer<WorldView>;
    bagCard: PaintLayer<InventoryCardView>;
    battle: PaintLayer<BattleView>;
    background: PaintLayer<BattleView>;
    backdrop: PaintLayer<BackdropView>;
    strike: PaintLayer<StrikeView>;
    target: PaintLayer<TargetView>;
    guide: PaintLayer<GuideView>;
    targetCaption: PaintLayer<TargetCaptionView>;
    badge: PaintLayer<TargetBadgeView>;
    stat: PaintLayer<TargetStatView>;
    gauge: PaintLayer<TensionView>;
    gaugeFill: PaintLayer<TensionPart>;
    gaugeMark: PaintLayer<TensionMarkView>;
    gaugeLabel: PaintLayer<TensionPart>;
    party: PaintLayer<BattleView & Point & {
        index: number;
        scale: number;
        pose: PartyPose;
        action?: ActionPose;
    }>;
    enemy: PaintLayer<BattleView & Point & {
        index: number;
        pose: EnemyPose;
        scale: number;
    }>;
    aim: PaintLayer<AimView>;
    label: PaintLayer<BattleView & Point & {
        index: number;
        pose: EnemyPose;
        visible: boolean;
    }>;
    number: PaintLayer<HealthNumberView>;
    impact: PaintLayer<BattleView & {
        heroes: readonly Point[];
        foes: readonly Point[];
    }>;
    bubble: PaintLayer<BubbleView & {
        c: Ink;
    }>;
    card: PaintLayer<PartyCardView>;
    life: PaintLayer<PartyCardView>;
    commands: PaintLayer<BattleView>;
    entry: PaintLayer<ListView>;
    helper: PaintLayer<HelperView>;
    description: PaintLayer<DescriptionView>;
    button: PaintLayer<BattleView & {
        button: MenuButton;
    }>;
    cursor: PaintLayer<BattleView & {
        button: MenuButton;
    }>;
    arena: PaintLayer<BoardView>;
    border: PaintLayer<BoardView & {
        edge: string;
    }>;
    field: PaintLayer<BoardView>;
    particle: PaintLayer<{
        c: Ink;
        particle: Particle;
        progress: number;
    }>;
    projectile: PaintLayer<BoardView & {
        bullet: Bullet;
    }>;
    graze: PaintLayer<BoardView>;
    soul: PaintLayer<BoardView>;
};
```

</details>

## [src/player/locales/index.ts](../src/player/locales/index.ts)

<a id="player-playerMessages"></a>

### `playerMessages`

来自 `project-ultra/player`

可在项目语言包中覆盖任何键。

<details>
<summary>展开完整声明</summary>

```ts
export const playerMessages: {
    'zh-CN': {
        "files.name": string;
        "files.hint": string;
        "files.input": string;
        "files.info": string;
        "files.confirm": string;
        "files.keep": string;
        "files.backup": string;
        "files.now": string;
        "files.about": string;
        "files.empty": string;
        "files.reading": string;
        "files.ready": string;
        "files.invalid": string;
        "files.stale": string;
        "files.size": string;
        "files.version": string;
        "files.project": string;
        "files.cancelled": string;
        "files.busy": string;
        "files.unavailable": string;
        "files.file": string;
        "files.text": string;
        "files.check": string;
        "files.select": string;
        "files.erase": string;
        "files.paste": string;
        "files.copy": string;
        "files.write": string;
        "files.download": string;
        title: string;
        "title.new": string;
        "title.continue": string;
        "title.options": string;
        "title.credits": string;
        "title.resume": string;
        "title.load": string;
        "title.back": string;
        "title.language": string;
        "title.voice": string;
        "title.music": string;
        "title.effects": string;
        "title.file": string;
        "title.restart": string;
        "title.replace": string;
        "title.keep": string;
        "title.unsaved": string;
        "title.motion": string;
        "title.flashes": string;
        "title.visual.system": string;
        "title.visual.reduced": string;
        "title.visual.full": string;
        "title.adjust.motion": string;
        "title.adjust.flashes": string;
        "title.adjust": string;
        "title.bad": string;
        "title.busy": string;
        "title.HP": string;
        "title.home": string;
        "controls.name": string;
        "controls.hint": string;
        "controls.keyboard": string;
        "controls.gamepad": string;
        "controls.keyboardHint": string;
        "controls.gamepadHint": string;
        "controls.touch": string;
        "controls.dpad": string;
        "controls.joystick": string;
        "controls.move.dpad": string;
        "controls.move.joystick": string;
        "controls.move.gamepad": string;
        "controls.touchHint": string;
        "controls.faces": string;
        "controls.faceHint": string;
        "controls.defaults": string;
        "controls.resetHint": string;
        "controls.reset": string;
        "controls.keep": string;
        "controls.cancel": string;
        "controls.stopped": string;
        "controls.applied": string;
        "controls.swapped": string;
        "controls.change": string;
        "controls.listening": string;
        "controls.pressKey": string;
        "controls.pressPad": string;
        "controls.onlyKey": string;
        "controls.onlyPad": string;
        "controls.action.ok": string;
        "controls.action.back": string;
        "controls.action.menu": string;
        "controls.action.pause": string;
        "controls.action.up": string;
        "controls.action.left": string;
        "controls.action.down": string;
        "controls.action.right": string;
        "controls.action.previous": string;
        "controls.action.next": string;
        "controls.action.view": string;
        "controls.action.mute": string;
        "title.memory": string;
        "title.choose": string;
        "title.noFile": string;
        "title.start": string;
        "storage.material": string;
        "guide.tp": string;
        "guide.tool": string;
        "guide.enemy": string;
        "guide.party": string;
        "guide.more": string;
        "guide.ready": string;
        "guide.tired": string;
        "guide.status": string;
        "guide.effect": string;
        "guide.move": string;
        "guide.seal": string;
        "guide.info": string;
        "guide.empty": string;
        "store.services": string;
        "store.trade": string;
        "store.talk": string;
        "store.weapon": string;
        "store.armor": string;
        "store.wait": string;
        "store.category": string;
        "store.empty": string;
        "store.funds": string;
        "store.changed": string;
        "store.held": string;
        "store.left": string;
        "store.buy": string;
        "store.sell": string;
        "store.direct": string;
        "store.rest": string;
        "store.well": string;
        "store.need": string;
        "store.get": string;
        "store.exchange": string;
        "store.crafted": string;
        "store.missing": string;
        "store.yes": string;
        "store.no": string;
        "store.more": string;
        "store.denied": string;
        "store.seen": string;
        "store.continue": string;
        "store.soldOut": string;
        "point.choose": string;
        "point.confirm": string;
        "point.empty": string;
        "point.saved": string;
        "point.invalid": string;
        "point.unavailable": string;
        "point.cancelled": string;
        "point.occupied": string;
        "point.failed": string;
        "point.busy": string;
        "point.done": string;
        "pause.title": string;
        "pause.held": string;
        "pause.help": string;
        "practice.wave": string;
        "practice.result": string;
        "practice.next": string;
        "practice.retry": string;
        "soul.free": string;
        "soul.gravity": string;
        "soul.shot": string;
        "soul.dash": string;
        "soul.guard": string;
        "soul.rail": string;
        "soul.light": string;
        "pad.directions": string;
        "pad.actions": string;
        "pad.up": string;
        "pad.right": string;
        "pad.down": string;
        "pad.left": string;
        "pad.ok": string;
        "pad.back": string;
        "pad.menu": string;
        "ui.slow": string;
        "ui.tether": string;
        "ui.mercy": string;
        "ui.ok": string;
        "ui.back": string;
        "ui.next": string;
        "ui.timing": string;
        "ui.target": string;
        "ui.action": string;
        "ui.branch": string;
        "ui.departed": string;
        "ui.won": string;
        "ui.lost": string;
        "ui.map": string;
        "ui.restart": string;
        "storage.title": string;
        "storage.hand": string;
        "storage.box": string;
        "storage.claims": string;
        "storage.due": string;
        "storage.claim": string;
        "storage.put": string;
        "storage.take": string;
        "storage.switch": string;
        "storage.boxFull": string;
        "storage.handFull": string;
        "storage.personal": string;
        "storage.readOnly": string;
        "storage.denied": string;
        "storage.collect": string;
        "storage.deposit": string;
        "storage.withdraw": string;
        "storage.access": string;
        "storage.sent": string;
        "storage.send": string;
        "storage.key": string;
        "storage.noSale": string;
        "storage.noSpace": string;
        "storage.full": string;
        "storage.waiting": string;
        "storage.hold": string;
        "bag.error": string;
        "bag.buy": string;
        "bag.sell": string;
        "bag.stock": string;
        "bag.recycle": string;
        "bag.rest": string;
        "bag.well": string;
        "bag.exit": string;
        "bag.bought": string;
        "bag.sold": string;
        "bag.used": string;
        "bag.defense": string;
        "bag.attack": string;
        "bag.remove": string;
        "bag.off": string;
        "bag.on": string;
        "bag.gear": string;
        "bag.target": string;
        "bag.bag": string;
        "bag.stats": string;
        "bag.empty": string;
        "bag.tabs": string;
        "bag.help": string;
        "ui.skip": string;
        "ui.miss": string;
        "ui.evade": string;
        "ui.defeat": string;
        "ui.block": string;
        "ui.down": string;
        "ui.turn": string;
        "ui.aim": string;
        "bag.recruits": string;
        "bag.joined": string;
        "bag.lost": string;
        "bag.tally": string;
        "soul.charge": string;
        "soul.platform": string;
        "ui.attempt": string;
        "ui.inventory": string;
        "retry.ok": string;
        "retry.menu": string;
        "retry.back": string;
        "soul.bounce": string;
        "bag.splitHeal": string;
        "bag.combat": string;
        "bag.slot": string;
        "bag.armor": string;
        "bag.emptySlot": string;
        "bag.blocked": string;
        "bag.compare": string;
        "bag.wear": string;
        "bag.page": string;
        "practice.replay": string;
        "practice.record": string;
        "pause.fault": string;
        "pause.retry": string;
        "bag.members": string;
    };
    en: {
        "files.name": string;
        "files.hint": string;
        "files.input": string;
        "files.info": string;
        "files.confirm": string;
        "files.keep": string;
        "files.backup": string;
        "files.now": string;
        "files.about": string;
        "files.empty": string;
        "files.reading": string;
        "files.ready": string;
        "files.invalid": string;
        "files.stale": string;
        "files.size": string;
        "files.version": string;
        "files.project": string;
        "files.cancelled": string;
        "files.busy": string;
        "files.unavailable": string;
        "files.file": string;
        "files.text": string;
        "files.check": string;
        "files.select": string;
        "files.erase": string;
        "files.paste": string;
        "files.copy": string;
        "files.write": string;
        "files.download": string;
        title: string;
        "title.new": string;
        "title.continue": string;
        "title.options": string;
        "title.credits": string;
        "title.resume": string;
        "title.load": string;
        "title.back": string;
        "title.language": string;
        "title.voice": string;
        "title.music": string;
        "title.effects": string;
        "title.file": string;
        "title.restart": string;
        "title.replace": string;
        "title.keep": string;
        "title.unsaved": string;
        "title.motion": string;
        "title.flashes": string;
        "title.visual.system": string;
        "title.visual.reduced": string;
        "title.visual.full": string;
        "title.adjust.motion": string;
        "title.adjust.flashes": string;
        "title.adjust": string;
        "title.bad": string;
        "title.busy": string;
        "title.HP": string;
        "title.home": string;
        "controls.name": string;
        "controls.hint": string;
        "controls.keyboard": string;
        "controls.gamepad": string;
        "controls.keyboardHint": string;
        "controls.gamepadHint": string;
        "controls.touch": string;
        "controls.dpad": string;
        "controls.joystick": string;
        "controls.move.dpad": string;
        "controls.move.joystick": string;
        "controls.move.gamepad": string;
        "controls.touchHint": string;
        "controls.faces": string;
        "controls.faceHint": string;
        "controls.defaults": string;
        "controls.resetHint": string;
        "controls.reset": string;
        "controls.keep": string;
        "controls.cancel": string;
        "controls.stopped": string;
        "controls.applied": string;
        "controls.swapped": string;
        "controls.change": string;
        "controls.listening": string;
        "controls.pressKey": string;
        "controls.pressPad": string;
        "controls.onlyKey": string;
        "controls.onlyPad": string;
        "controls.action.ok": string;
        "controls.action.back": string;
        "controls.action.menu": string;
        "controls.action.pause": string;
        "controls.action.up": string;
        "controls.action.left": string;
        "controls.action.down": string;
        "controls.action.right": string;
        "controls.action.previous": string;
        "controls.action.next": string;
        "controls.action.view": string;
        "controls.action.mute": string;
        "title.memory": string;
        "title.choose": string;
        "title.noFile": string;
        "title.start": string;
        "storage.material": string;
        "guide.tp": string;
        "guide.tool": string;
        "guide.enemy": string;
        "guide.party": string;
        "guide.more": string;
        "guide.ready": string;
        "guide.tired": string;
        "guide.status": string;
        "guide.effect": string;
        "guide.move": string;
        "guide.seal": string;
        "guide.info": string;
        "guide.empty": string;
        "store.services": string;
        "store.trade": string;
        "store.talk": string;
        "store.weapon": string;
        "store.armor": string;
        "store.wait": string;
        "store.category": string;
        "store.empty": string;
        "store.funds": string;
        "store.changed": string;
        "store.held": string;
        "store.left": string;
        "store.buy": string;
        "store.sell": string;
        "store.direct": string;
        "store.rest": string;
        "store.well": string;
        "store.need": string;
        "store.get": string;
        "store.exchange": string;
        "store.crafted": string;
        "store.missing": string;
        "store.yes": string;
        "store.no": string;
        "store.more": string;
        "store.denied": string;
        "store.seen": string;
        "store.continue": string;
        "store.soldOut": string;
        "point.choose": string;
        "point.confirm": string;
        "point.empty": string;
        "point.saved": string;
        "point.invalid": string;
        "point.unavailable": string;
        "point.cancelled": string;
        "point.occupied": string;
        "point.failed": string;
        "point.busy": string;
        "point.done": string;
        "pause.title": string;
        "pause.held": string;
        "pause.help": string;
        "practice.wave": string;
        "practice.result": string;
        "practice.next": string;
        "practice.retry": string;
        "soul.free": string;
        "soul.gravity": string;
        "soul.shot": string;
        "soul.dash": string;
        "soul.guard": string;
        "soul.rail": string;
        "soul.light": string;
        "pad.directions": string;
        "pad.actions": string;
        "pad.up": string;
        "pad.right": string;
        "pad.down": string;
        "pad.left": string;
        "pad.ok": string;
        "pad.back": string;
        "pad.menu": string;
        "ui.slow": string;
        "ui.tether": string;
        "ui.mercy": string;
        "ui.ok": string;
        "ui.back": string;
        "ui.next": string;
        "ui.timing": string;
        "ui.target": string;
        "ui.action": string;
        "ui.branch": string;
        "ui.departed": string;
        "ui.won": string;
        "ui.lost": string;
        "ui.map": string;
        "ui.restart": string;
        "storage.title": string;
        "storage.hand": string;
        "storage.box": string;
        "storage.claims": string;
        "storage.due": string;
        "storage.claim": string;
        "storage.put": string;
        "storage.take": string;
        "storage.switch": string;
        "storage.boxFull": string;
        "storage.handFull": string;
        "storage.personal": string;
        "storage.readOnly": string;
        "storage.denied": string;
        "storage.collect": string;
        "storage.deposit": string;
        "storage.withdraw": string;
        "storage.access": string;
        "storage.sent": string;
        "storage.send": string;
        "storage.key": string;
        "storage.noSale": string;
        "storage.noSpace": string;
        "storage.full": string;
        "storage.waiting": string;
        "storage.hold": string;
        "bag.error": string;
        "bag.buy": string;
        "bag.sell": string;
        "bag.stock": string;
        "bag.recycle": string;
        "bag.rest": string;
        "bag.well": string;
        "bag.exit": string;
        "bag.bought": string;
        "bag.sold": string;
        "bag.used": string;
        "bag.defense": string;
        "bag.attack": string;
        "bag.remove": string;
        "bag.off": string;
        "bag.on": string;
        "bag.gear": string;
        "bag.target": string;
        "bag.bag": string;
        "bag.stats": string;
        "bag.empty": string;
        "bag.tabs": string;
        "bag.help": string;
        "ui.skip": string;
        "ui.miss": string;
        "ui.evade": string;
        "ui.defeat": string;
        "ui.block": string;
        "ui.down": string;
        "ui.turn": string;
        "ui.aim": string;
        "bag.recruits": string;
        "bag.joined": string;
        "bag.lost": string;
        "bag.tally": string;
        "soul.charge": string;
        "soul.platform": string;
        "ui.attempt": string;
        "ui.inventory": string;
        "retry.ok": string;
        "retry.menu": string;
        "retry.back": string;
        "soul.bounce": string;
        "bag.splitHeal": string;
        "bag.combat": string;
        "bag.slot": string;
        "bag.armor": string;
        "bag.emptySlot": string;
        "bag.blocked": string;
        "bag.compare": string;
        "bag.wear": string;
        "bag.page": string;
        "practice.replay": string;
        "practice.record": string;
        "pause.fault": string;
        "pause.retry": string;
        "bag.members": string;
    };
    ja: {
        "files.name": string;
        "files.hint": string;
        "files.input": string;
        "files.info": string;
        "files.confirm": string;
        "files.keep": string;
        "files.backup": string;
        "files.now": string;
        "files.about": string;
        "files.empty": string;
        "files.reading": string;
        "files.ready": string;
        "files.invalid": string;
        "files.stale": string;
        "files.size": string;
        "files.version": string;
        "files.project": string;
        "files.cancelled": string;
        "files.busy": string;
        "files.unavailable": string;
        "files.file": string;
        "files.text": string;
        "files.check": string;
        "files.select": string;
        "files.erase": string;
        "files.paste": string;
        "files.copy": string;
        "files.write": string;
        "files.download": string;
        title: string;
        "title.new": string;
        "title.continue": string;
        "title.options": string;
        "title.credits": string;
        "title.resume": string;
        "title.load": string;
        "title.back": string;
        "title.language": string;
        "title.voice": string;
        "title.music": string;
        "title.effects": string;
        "title.file": string;
        "title.restart": string;
        "title.replace": string;
        "title.keep": string;
        "title.unsaved": string;
        "title.motion": string;
        "title.flashes": string;
        "title.visual.system": string;
        "title.visual.reduced": string;
        "title.visual.full": string;
        "title.adjust.motion": string;
        "title.adjust.flashes": string;
        "title.adjust": string;
        "title.bad": string;
        "title.busy": string;
        "title.HP": string;
        "title.home": string;
        "controls.name": string;
        "controls.hint": string;
        "controls.keyboard": string;
        "controls.gamepad": string;
        "controls.keyboardHint": string;
        "controls.gamepadHint": string;
        "controls.touch": string;
        "controls.dpad": string;
        "controls.joystick": string;
        "controls.move.dpad": string;
        "controls.move.joystick": string;
        "controls.move.gamepad": string;
        "controls.touchHint": string;
        "controls.faces": string;
        "controls.faceHint": string;
        "controls.defaults": string;
        "controls.resetHint": string;
        "controls.reset": string;
        "controls.keep": string;
        "controls.cancel": string;
        "controls.stopped": string;
        "controls.applied": string;
        "controls.swapped": string;
        "controls.change": string;
        "controls.listening": string;
        "controls.pressKey": string;
        "controls.pressPad": string;
        "controls.onlyKey": string;
        "controls.onlyPad": string;
        "controls.action.ok": string;
        "controls.action.back": string;
        "controls.action.menu": string;
        "controls.action.pause": string;
        "controls.action.up": string;
        "controls.action.left": string;
        "controls.action.down": string;
        "controls.action.right": string;
        "controls.action.previous": string;
        "controls.action.next": string;
        "controls.action.view": string;
        "controls.action.mute": string;
        "title.memory": string;
        "title.choose": string;
        "title.noFile": string;
        "title.start": string;
        "storage.material": string;
        "guide.tp": string;
        "guide.tool": string;
        "guide.enemy": string;
        "guide.party": string;
        "guide.more": string;
        "guide.ready": string;
        "guide.tired": string;
        "guide.status": string;
        "guide.effect": string;
        "guide.move": string;
        "guide.seal": string;
        "guide.info": string;
        "guide.empty": string;
        "store.services": string;
        "store.trade": string;
        "store.talk": string;
        "store.weapon": string;
        "store.armor": string;
        "store.wait": string;
        "store.category": string;
        "store.empty": string;
        "store.funds": string;
        "store.changed": string;
        "store.held": string;
        "store.left": string;
        "store.buy": string;
        "store.sell": string;
        "store.direct": string;
        "store.rest": string;
        "store.well": string;
        "store.need": string;
        "store.get": string;
        "store.exchange": string;
        "store.crafted": string;
        "store.missing": string;
        "store.yes": string;
        "store.no": string;
        "store.more": string;
        "store.denied": string;
        "store.seen": string;
        "store.continue": string;
        "store.soldOut": string;
        "point.choose": string;
        "point.confirm": string;
        "point.empty": string;
        "point.saved": string;
        "point.invalid": string;
        "point.unavailable": string;
        "point.cancelled": string;
        "point.occupied": string;
        "point.failed": string;
        "point.busy": string;
        "point.done": string;
        "pause.title": string;
        "pause.held": string;
        "pause.help": string;
        "practice.wave": string;
        "practice.result": string;
        "practice.next": string;
        "practice.retry": string;
        "soul.free": string;
        "soul.gravity": string;
        "soul.shot": string;
        "soul.dash": string;
        "soul.guard": string;
        "soul.rail": string;
        "soul.light": string;
        "pad.directions": string;
        "pad.actions": string;
        "pad.up": string;
        "pad.right": string;
        "pad.down": string;
        "pad.left": string;
        "pad.ok": string;
        "pad.back": string;
        "pad.menu": string;
        "ui.slow": string;
        "ui.tether": string;
        "ui.mercy": string;
        "ui.ok": string;
        "ui.back": string;
        "ui.next": string;
        "ui.timing": string;
        "ui.target": string;
        "ui.action": string;
        "ui.branch": string;
        "ui.departed": string;
        "ui.won": string;
        "ui.lost": string;
        "ui.map": string;
        "ui.restart": string;
        "storage.title": string;
        "storage.hand": string;
        "storage.box": string;
        "storage.claims": string;
        "storage.due": string;
        "storage.claim": string;
        "storage.put": string;
        "storage.take": string;
        "storage.switch": string;
        "storage.boxFull": string;
        "storage.handFull": string;
        "storage.personal": string;
        "storage.readOnly": string;
        "storage.denied": string;
        "storage.collect": string;
        "storage.deposit": string;
        "storage.withdraw": string;
        "storage.access": string;
        "storage.sent": string;
        "storage.send": string;
        "storage.key": string;
        "storage.noSale": string;
        "storage.noSpace": string;
        "storage.full": string;
        "storage.waiting": string;
        "storage.hold": string;
        "bag.error": string;
        "bag.buy": string;
        "bag.sell": string;
        "bag.stock": string;
        "bag.recycle": string;
        "bag.rest": string;
        "bag.well": string;
        "bag.exit": string;
        "bag.bought": string;
        "bag.sold": string;
        "bag.used": string;
        "bag.defense": string;
        "bag.attack": string;
        "bag.remove": string;
        "bag.off": string;
        "bag.on": string;
        "bag.gear": string;
        "bag.target": string;
        "bag.bag": string;
        "bag.stats": string;
        "bag.empty": string;
        "bag.tabs": string;
        "bag.help": string;
        "ui.skip": string;
        "ui.miss": string;
        "ui.evade": string;
        "ui.defeat": string;
        "ui.block": string;
        "ui.down": string;
        "ui.turn": string;
        "ui.aim": string;
        "bag.recruits": string;
        "bag.joined": string;
        "bag.lost": string;
        "bag.tally": string;
        "soul.charge": string;
        "soul.platform": string;
        "ui.attempt": string;
        "ui.inventory": string;
        "retry.ok": string;
        "retry.menu": string;
        "retry.back": string;
        "soul.bounce": string;
        "bag.splitHeal": string;
        "bag.combat": string;
        "bag.slot": string;
        "bag.armor": string;
        "bag.emptySlot": string;
        "bag.blocked": string;
        "bag.compare": string;
        "bag.wear": string;
        "bag.page": string;
        "practice.replay": string;
        "practice.record": string;
        "pause.fault": string;
        "pause.retry": string;
        "bag.members": string;
    };
};
```

</details>

## [src/player/looks/bind.ts](../src/player/looks/bind.ts)

<a id="player-LookContext"></a>

### `LookContext`

来自 `project-ultra/player`

每次绘制前可按当前行、发言人、目标或预算判断是否启用。

```ts
export type LookContext = ({
    part: 'gauge';
} & Pick<TensionView, 'battle' | 'time' | 'readout'>) | ({
    part: 'list';
} & ListRow) | ({
    part: 'target';
} & TargetRow) | ({
    part: 'card';
} & PartyCardContext) | ({
    part: 'aim';
} & AimContext) | ({
    part: 'strike';
} & StrikeContext) | {
    part: 'bubble';
    battle: Encounter;
    line: SpeechFrame;
};
```

<a id="player-LookOptions"></a>

### `LookOptions`

来自 `project-ultra/player`

条件按画面重新计算。高优先级后应用，不改动任何上一层的对象。

```ts
export interface LookOptions {
  priority?: number;
  when?: (context: Readonly<LookContext>) => boolean;
}
```

<a id="player-applyBattleLook"></a>

### `applyBattleLook`

来自 `project-ultra/player`

在一个游戏的样式链中叠加局部战斗外观。可从事件监听器临时安装。

- 参数 `owner`　绑定到插件、战斗或单一敌人的生命周期。
- 参数 `look`　可序列化的外观。校验整份配置成功后才挂载。
- 参数 `options`　可按战斗实例和组件状态筛选。无条件时影响同一游戏的所有战斗。
- **返回值**　立即撤下这层外观。所有者释放时也会自动撤下。

```ts
export function applyBattleLook(owner: GameScope, look: BattleLook, options?: LookOptions): () => void;
```

## [src/player/looks/model.ts](../src/player/looks/model.ts)

签名中使用的本地类型

```ts
type Fields = typeof lookFields;
type Value<T> = T extends {
    values: readonly (infer U)[];
} ? U : T extends {
    kind: 'range';
} ? number : string;
```

<a id="player-lookFields"></a>

### `lookFields`

来自 `project-ultra/player`

外观字段、输入类型和参考值。initial 供编辑器显示，读取时不会把参考值写入未修改的属性。

颜色为六位十六进制。长度为逻辑像素，goalPercent 从出口向入口计量。

<details>
<summary>展开完整声明</summary>

```ts
export const lookFields: Readonly<{
    gauge: Readonly<{
        flow: Readonly<{
            readonly kind: "choice";
            readonly initial: string;
            readonly values: readonly [
                "up",
                "down",
                "right",
                "left"
            ];
        }>;
        labelSide: Readonly<{
            readonly kind: "choice";
            readonly initial: string;
            readonly values: readonly [
                "auto",
                "left",
                "right",
                "hidden"
            ];
        }>;
        digits: Readonly<{
            readonly kind: "choice";
            readonly initial: string;
            readonly values: readonly [
                "native",
                "printed",
                "numeric"
            ];
        }>;
        ticks: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        skills: Readonly<{
            readonly kind: "choice";
            readonly initial: string;
            readonly values: readonly [
                "hidden",
                "team",
                "actor"
            ];
        }>;
        reached: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        labelBack: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        labelOpacity: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        unreached: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        x: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        y: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        fill: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        ink: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        dark: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        darkFull: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        reserved: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        income: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        cost: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        full: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        empty: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        shortfall: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        edge: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        width: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        height: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        size: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
    }>;
    card: Readonly<{
        numbers: Readonly<{
            readonly kind: "choice";
            readonly initial: string;
            readonly values: readonly [
                "fraction",
                "hp",
                "percent",
                "hidden"
            ];
        }>;
        portrait: Readonly<{
            readonly kind: "choice";
            readonly initial: string;
            readonly values: readonly [
                "native",
                "hidden",
                "always"
            ];
        }>;
        status: Readonly<{
            readonly kind: "choice";
            readonly initial: string;
            readonly values: readonly [
                "cycle",
                "first",
                "hidden"
            ];
        }>;
        seconds: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        lowAt: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        low: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        ink: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        down: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        shield: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        empty: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        background: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        segments: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        barHeight: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        barWidth: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        hpSize: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        nameSize: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        statusSize: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
    }>;
    target: Readonly<{
        forecast: Readonly<{
            readonly kind: "choice";
            readonly initial: string;
            readonly values: readonly [
                "hidden",
                "focused",
                "candidates"
            ];
        }>;
        gainColor: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        lossColor: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        readout: Readonly<{
            readonly kind: "choice";
            readonly initial: string;
            readonly values: readonly [
                "native",
                "hp",
                "percent",
                "bars",
                "focusNumbers",
                "conceal"
            ];
        }>;
        caption: Readonly<{
            readonly kind: "choice";
            readonly initial: string;
            readonly values: readonly [
                "auto",
                "always",
                "hidden"
            ];
        }>;
        columns: Readonly<{
            readonly kind: "choice";
            readonly initial: string;
            readonly values: readonly [
                "native",
                "vitals",
                "mercyOnly",
                "names"
            ];
        }>;
        statusInfo: Readonly<{
            readonly kind: "choice";
            readonly initial: string;
            readonly values: readonly [
                "hidden",
                "turns",
                "effects"
            ];
        }>;
        phaseInfo: Readonly<{
            readonly kind: "choice";
            readonly initial: string;
            readonly values: readonly [
                "hidden",
                "stage",
                "clock"
            ];
        }>;
        captionX: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        captionY: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        captionSeconds: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        badgeSize: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        badgesMode: Readonly<{
            readonly kind: "choice";
            readonly initial: string;
            readonly values: readonly [
                "native",
                "focused",
                "symbols",
                "hidden"
            ];
        }>;
        headings: Readonly<{
            readonly kind: "choice";
            readonly initial: string;
            readonly values: readonly [
                "native",
                "hidden"
            ];
        }>;
        lockColor: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        headingSize: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        hp: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        mercy: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        selected: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        meterWidth: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        meterHeight: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        size: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        valueSize: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
    }>;
    aim: Readonly<{
        shape: Readonly<{
            readonly kind: "choice";
            readonly initial: string;
            readonly values: readonly [
                "arrow",
                "chevron",
                "diamond",
                "brackets",
                "hidden"
            ];
        }>;
        side: Readonly<{
            readonly kind: "choice";
            readonly initial: string;
            readonly values: readonly [
                "auto",
                "left",
                "right",
                "top",
                "bottom"
            ];
        }>;
        color: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        shadow: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        others: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        size: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        gap: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        pulse: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        dx: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        dy: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
    }>;
    list: Readonly<{
        helpers: Readonly<{
            readonly kind: "choice";
            readonly initial: string;
            readonly values: readonly [
                "faces",
                "marks",
                "hidden"
            ];
        }>;
        prices: Readonly<{
            readonly kind: "choice";
            readonly initial: string;
            readonly values: readonly [
                "line",
                "hint",
                "both",
                "hidden"
            ];
        }>;
        size: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        hintSize: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        priceSize: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        hintSeconds: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        color: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        selected: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        muted: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        price: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        divider: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        warning: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
    }>;
    strike: Readonly<{
        direction: Readonly<{
            readonly kind: "choice";
            readonly initial: string;
            readonly values: readonly [
                "native",
                "forward",
                "reverse",
                "odd",
                "even"
            ];
        }>;
        goalPercent: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        height: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        perfect: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        edge: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        empty: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        muted: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
    }>;
    bubble: Readonly<{
        align: Readonly<{
            readonly kind: "choice";
            readonly initial: string;
            readonly values: readonly [
                "left",
                "center",
                "right"
            ];
        }>;
        size: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        width: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        rows: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        padding: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        tail: Readonly<{
            readonly kind: "range";
            readonly initial: number;
            readonly min: number;
            readonly max: number;
        }>;
        color: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        background: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
        border: Readonly<{
            readonly kind: "color";
            readonly initial: string;
        }>;
    }>;
}>;
```

</details>

<a id="player-LookPart"></a>

### `LookPart`

来自 `project-ultra/player`

可以分别装卸或组合的外观部分。

```ts
export type LookPart = keyof typeof lookFields;
```

<a id="player-BattleLook"></a>

### `BattleLook`

来自 `project-ultra/player`

只保存发生变化的字段。绘制回调、脚本、任意 CSS 和外部资源不属于该格式。

```ts
export type BattleLook = {
    [P in LookPart]?: {
        [K in keyof Fields[P]]?: Value<Fields[P][K]>;
    };
};
```

<a id="player-readBattleLook"></a>

### `readBattleLook`

来自 `project-ultra/player`

校验来自 JSON 的局部外观。返回独立快照，未知项或越界值会报出具体字段。

- 参数 `value`　只读入自有字段。空对象表示完全继承。
- **异常**　RangeError 未知部分、未知字段、错误类型或不支持的值。

```ts
export function readBattleLook(value: unknown): BattleLook;
```

## [src/player/looks/stack.ts](../src/player/looks/stack.ts)

<a id="player-BattleLookStack"></a>

### `BattleLookStack`

来自 `project-ultra/player`

共用一次排版的外观栈。按优先级逐字段合并，较高层可以重新开放被下层隐藏的列或读数。

```ts
export class BattleLookStack {
  static forGame(game: Game): BattleLookStack;
  constructor(owner: GameScope, priority?: number);
  add(owner: GameScope, look: BattleLook, options?: LookOptions): import("../../engine/index.ts").Cancel;
  get size(): number;
  dispose(): void;
}
```

#### `forGame`

首次访问时为游戏创建公共栈。剧情、训练和试战各自拥有一份，外部插件从宿主提供的 PluginKit 取类。

组优先级为 -10，常规脚本还能继续调整。插件只撤下自己通过 add 装入的层，不要销毁公共栈。

#### `constructor`

priority 是整组相对于其他画笔样式的优先级。owner 释放时移除全部层。

#### `add`

安装一层。条件只在指定组件取值时检查。owner 必须与栈共享事件总线。

- **返回值**　提前移除本层的函数，不影响其他层。

#### `size`

当前持有的外观层数。

#### `dispose`

退出当前机制时提前移除整组。

## [src/player/paint.ts](../src/player/paint.ts)

<a id="kit-Ink"></a>

### `Ink`

来自 `project-ultra/kit`

默认画布的 2D 上下文。

```ts
export type Ink = CanvasRenderingContext2D;
```

<a id="kit-text"></a>

### `text`

来自 `project-ultra/kit`

在统一的逻辑坐标系绘制文本。

```ts
export function text(c: Ink, str: string, x: number, y: number, size?: number, color?: string, align?: CanvasTextAlign, maxWidth?: number): void;
```

<a id="kit-frame"></a>

### `frame`

来自 `project-ultra/kit`

在整像素位置画带边框的窗口。

```ts
export function frame(c: Ink, x: number, y: number, w: number, h: number, edge: string, fill: string, b?: number): void;
```

<a id="kit-stamp"></a>

### `stamp`

来自 `project-ultra/kit`

以 # 为实心像素的图案。

```ts
export function stamp(c: Ink, shape: readonly string[], x: number, y: number, scale: number, color: string): void;
```

<a id="kit-glint"></a>

### `glint`

来自 `project-ultra/kit`

绘制逐渐变细的四角星。

```ts
export function glint(c: Ink, x: number, y: number, radius: number, color: string): void;
```

<a id="kit-glow"></a>

### `glow`

来自 `project-ultra/kit`

用径向渐变叠加局部高光，接受 Canvas 支持的颜色。

```ts
export function glow(c: Ink, x: number, y: number, radius: number, color: string): void;
```

<a id="kit-outlined"></a>

### `outlined`

来自 `project-ultra/kit`

加黑色描边的浮动数值和战斗提示。

```ts
export function outlined(c: Ink, message: string, x: number, y: number, size: number, color: string): void;
```

<a id="kit-grid"></a>

### `grid`

来自 `project-ultra/kit`

深色双层方格。两层独立平移，保持整像素线条与弹体之间的对比度。

```ts
export function grid(c: Ink, time: number, height?: number): void;
```

## [src/player/pixels.ts](../src/player/pixels.ts)

<a id="player-fitPixels"></a>

### `fitPixels`

来自 `project-ultra/player`

放大时保留硬边，物理像素不足时让浏览器采样相邻像素，避免文字缺笔。

- 参数 `canvas`　CSS 宽高服从布局、位图保持逻辑分辨率的画布。
- **返回值**　停止监听并恢复调用前的行内样式。建议由页面或组件持有。

```ts
export function fitPixels(canvas: HTMLCanvasElement): () => void;
```

## [src/player/plugin-file.ts](../src/player/plugin-file.ts)

<a id="player-pluginKit"></a>

### `pluginKit`

来自 `project-ultra/player`

与播放器共享的引擎类和画笔。离线插件无需重复打包底层实现。

<details>
<summary>展开完整声明</summary>

```ts
export function pluginKit(): Readonly<{
    engine: typeof engine;
    paint: typeof paint;
    layers: {
        title: PaintLayer<import("./index.ts").TitleView>;
        titleArt: PaintLayer<import("./index.ts").TitleView>;
        titleRow: PaintLayer<import("./index.ts").TitleRowView>;
        actorMark: PaintLayer<import("./index.ts").ActorMarkView>;
        sceneTrack: PaintLayer<import("./storyboard.ts").SceneTrackView>;
        world: PaintLayer<import("./layers.ts").WorldView>;
        map: PaintLayer<import("./layers.ts").WorldView>;
        horizon: PaintLayer<import("./layers.ts").ProjectedView>;
        terrain: PaintLayer<import("./layers.ts").ProjectedView>;
        relief: PaintLayer<import("./layers.ts").ReliefView>;
        viewSwitch: PaintLayer<import("./index.ts").ViewSwitchPanel>;
        sprite: PaintLayer<import("./layers.ts").SpriteView>;
        npc: PaintLayer<import("./layers.ts").WorldView & {
            npc: engine.NPC;
        }>;
        walker: PaintLayer<import("./layers.ts").WorldView & {
            actor: engine.Actor;
            index: number;
        }>;
        scene: PaintLayer<import("./layers.ts").WorldView>;
        dialogue: PaintLayer<import("./layers.ts").WorldView & {
            line: engine.Dialogue;
        }>;
        inventory: PaintLayer<import("./layers.ts").WorldView>;
        bagCard: PaintLayer<import("./inventory-cards.ts").InventoryCardView>;
        battle: PaintLayer<import("./layers.ts").BattleView>;
        background: PaintLayer<import("./layers.ts").BattleView>;
        backdrop: PaintLayer<import("./index.ts").BackdropView>;
        strike: PaintLayer<import("./index.ts").StrikeView>;
        target: PaintLayer<import("./index.ts").TargetView>;
        guide: PaintLayer<import("./index.ts").GuideView>;
        targetCaption: PaintLayer<import("./index.ts").TargetCaptionView>;
        badge: PaintLayer<import("./index.ts").TargetBadgeView>;
        stat: PaintLayer<import("./index.ts").TargetStatView>;
        gauge: PaintLayer<import("./index.ts").TensionView>;
        gaugeFill: PaintLayer<import("./index.ts").TensionPart>;
        gaugeMark: PaintLayer<import("./index.ts").TensionMarkView>;
        gaugeLabel: PaintLayer<import("./index.ts").TensionPart>;
        party: PaintLayer<import("./layers.ts").BattleView & engine.Point & {
            index: number;
            scale: number;
            pose: import("./battle.ts").PartyPose;
            action?: import("./index.ts").ActionPose;
        }>;
        enemy: PaintLayer<import("./layers.ts").BattleView & engine.Point & {
            index: number;
            pose: engine.EnemyPose;
            scale: number;
        }>;
        aim: PaintLayer<import("./index.ts").AimView>;
        label: PaintLayer<import("./layers.ts").BattleView & engine.Point & {
            index: number;
            pose: engine.EnemyPose;
            visible: boolean;
        }>;
        number: PaintLayer<import("./index.ts").HealthNumberView>;
        impact: PaintLayer<import("./layers.ts").BattleView & {
            heroes: readonly engine.Point[];
            foes: readonly engine.Point[];
        }>;
        bubble: PaintLayer<import("./bubbles.ts").BubbleView & {
            c: paint.Ink;
        }>;
        card: PaintLayer<import("./index.ts").PartyCardView>;
        life: PaintLayer<import("./index.ts").PartyCardView>;
        commands: PaintLayer<import("./layers.ts").BattleView>;
        entry: PaintLayer<import("./index.ts").ListView>;
        helper: PaintLayer<import("./index.ts").HelperView>;
        description: PaintLayer<import("./index.ts").DescriptionView>;
        button: PaintLayer<import("./layers.ts").BattleView & {
            button: engine.MenuButton;
        }>;
        cursor: PaintLayer<import("./layers.ts").BattleView & {
            button: engine.MenuButton;
        }>;
        arena: PaintLayer<import("./layers.ts").BoardView>;
        border: PaintLayer<import("./layers.ts").BoardView & {
            edge: string;
        }>;
        field: PaintLayer<import("./layers.ts").BoardView>;
        particle: PaintLayer<{
            c: paint.Ink;
            particle: engine.Particle;
            progress: number;
        }>;
        projectile: PaintLayer<import("./layers.ts").BoardView & {
            bullet: engine.Bullet;
        }>;
        graze: PaintLayer<import("./layers.ts").BoardView>;
        soul: PaintLayer<import("./layers.ts").BoardView>;
    };
    styles: {
        visuals: import("./styles.ts").StyleLayer<import("./visuals.ts").VisualEffects, {
            area: import("./visuals.ts").VisualArea;
        }>;
        title: import("./styles.ts").StyleLayer<import("./index.ts").TitleLayout, import("./index.ts").TitleContext>;
        viewSwitch: import("./styles.ts").StyleLayer<import("./index.ts").ViewSwitchStyle, import("./index.ts").ViewSwitchContext>;
        walker: import("./styles.ts").StyleLayer<engine.Actor, import("./styles.ts").WalkerContext>;
        depth: import("./styles.ts").StyleLayer<import("./styles.ts").DepthStyle, import("./styles.ts").DepthContext>;
        scene: import("./styles.ts").StyleLayer<{
            create?: (id: string, game: engine.Game) => engine.Cutscene<paint.Ink> | undefined;
        }, {
            id: string;
            game: engine.Game;
        }>;
        score: import("./styles.ts").StyleLayer<{
            track: import("./audio.ts").Score;
        }, {
            game: engine.Game;
            battle?: engine.Encounter;
            scene: import("./audio.ts").MusicScene;
        }>;
        bagCard: import("./styles.ts").StyleLayer<import("./inventory-cards.ts").InventoryCardStyle, import("./inventory-cards.ts").InventoryCardContext>;
        party: import("./styles.ts").StyleLayer<import("./index.ts").PartyPlacement, import("./index.ts").PartyFormationContext>;
        formation: import("./styles.ts").StyleLayer<import("./index.ts").EnemyPlacement, import("./index.ts").FormationContext>;
        strike: import("./styles.ts").StyleLayer<import("./index.ts").StrikeStyle, import("./index.ts").StrikeContext>;
        list: import("./styles.ts").StyleLayer<import("./index.ts").ListStyle, import("./index.ts").ListRow>;
        card: import("./styles.ts").StyleLayer<import("./index.ts").PartyCardStyle, import("./index.ts").PartyCardContext>;
        aim: import("./styles.ts").StyleLayer<import("./index.ts").AimStyle, import("./index.ts").AimContext>;
        target: import("./styles.ts").StyleLayer<import("./index.ts").TargetStyle, import("./index.ts").TargetRow>;
        gauge: import("./styles.ts").StyleLayer<import("./index.ts").TensionStyle, Pick<import("./index.ts").TensionView, "time" | "battle" | "readout">>;
        bubble: import("./styles.ts").StyleLayer<import("./bubbles.ts").BubbleStyle, {
            battle: engine.Encounter;
            line: engine.SpeechFrame;
        }>;
        dialogue: import("./styles.ts").StyleLayer<import("./dialogue-layout.ts").DialogueStyle, {
            game: engine.Game;
            line: engine.Dialogue;
        }>;
    };
    visualEffects: typeof visualEffects;
    applyBattleLook: typeof applyBattleLook;
    BattleLookStack: typeof BattleLookStack;
    readBattleLook: typeof readBattleLook;
    lookFields: Readonly<{
        gauge: Readonly<{
            flow: Readonly<{
                readonly kind: "choice";
                readonly initial: string;
                readonly values: readonly [
                    "up",
                    "down",
                    "right",
                    "left"
                ];
            }>;
            labelSide: Readonly<{
                readonly kind: "choice";
                readonly initial: string;
                readonly values: readonly [
                    "auto",
                    "left",
                    "right",
                    "hidden"
                ];
            }>;
            digits: Readonly<{
                readonly kind: "choice";
                readonly initial: string;
                readonly values: readonly [
                    "native",
                    "printed",
                    "numeric"
                ];
            }>;
            ticks: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            skills: Readonly<{
                readonly kind: "choice";
                readonly initial: string;
                readonly values: readonly [
                    "hidden",
                    "team",
                    "actor"
                ];
            }>;
            reached: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            labelBack: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            labelOpacity: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            unreached: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            x: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            y: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            fill: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            ink: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            dark: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            darkFull: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            reserved: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            income: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            cost: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            full: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            empty: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            shortfall: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            edge: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            width: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            height: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            size: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
        }>;
        card: Readonly<{
            numbers: Readonly<{
                readonly kind: "choice";
                readonly initial: string;
                readonly values: readonly [
                    "fraction",
                    "hp",
                    "percent",
                    "hidden"
                ];
            }>;
            portrait: Readonly<{
                readonly kind: "choice";
                readonly initial: string;
                readonly values: readonly [
                    "native",
                    "hidden",
                    "always"
                ];
            }>;
            status: Readonly<{
                readonly kind: "choice";
                readonly initial: string;
                readonly values: readonly [
                    "cycle",
                    "first",
                    "hidden"
                ];
            }>;
            seconds: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            lowAt: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            low: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            ink: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            down: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            shield: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            empty: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            background: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            segments: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            barHeight: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            barWidth: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            hpSize: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            nameSize: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            statusSize: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
        }>;
        target: Readonly<{
            forecast: Readonly<{
                readonly kind: "choice";
                readonly initial: string;
                readonly values: readonly [
                    "hidden",
                    "focused",
                    "candidates"
                ];
            }>;
            gainColor: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            lossColor: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            readout: Readonly<{
                readonly kind: "choice";
                readonly initial: string;
                readonly values: readonly [
                    "native",
                    "hp",
                    "percent",
                    "bars",
                    "focusNumbers",
                    "conceal"
                ];
            }>;
            caption: Readonly<{
                readonly kind: "choice";
                readonly initial: string;
                readonly values: readonly [
                    "auto",
                    "always",
                    "hidden"
                ];
            }>;
            columns: Readonly<{
                readonly kind: "choice";
                readonly initial: string;
                readonly values: readonly [
                    "native",
                    "vitals",
                    "mercyOnly",
                    "names"
                ];
            }>;
            statusInfo: Readonly<{
                readonly kind: "choice";
                readonly initial: string;
                readonly values: readonly [
                    "hidden",
                    "turns",
                    "effects"
                ];
            }>;
            phaseInfo: Readonly<{
                readonly kind: "choice";
                readonly initial: string;
                readonly values: readonly [
                    "hidden",
                    "stage",
                    "clock"
                ];
            }>;
            captionX: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            captionY: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            captionSeconds: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            badgeSize: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            badgesMode: Readonly<{
                readonly kind: "choice";
                readonly initial: string;
                readonly values: readonly [
                    "native",
                    "focused",
                    "symbols",
                    "hidden"
                ];
            }>;
            headings: Readonly<{
                readonly kind: "choice";
                readonly initial: string;
                readonly values: readonly [
                    "native",
                    "hidden"
                ];
            }>;
            lockColor: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            headingSize: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            hp: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            mercy: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            selected: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            meterWidth: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            meterHeight: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            size: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            valueSize: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
        }>;
        aim: Readonly<{
            shape: Readonly<{
                readonly kind: "choice";
                readonly initial: string;
                readonly values: readonly [
                    "arrow",
                    "chevron",
                    "diamond",
                    "brackets",
                    "hidden"
                ];
            }>;
            side: Readonly<{
                readonly kind: "choice";
                readonly initial: string;
                readonly values: readonly [
                    "auto",
                    "left",
                    "right",
                    "top",
                    "bottom"
                ];
            }>;
            color: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            shadow: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            others: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            size: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            gap: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            pulse: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            dx: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            dy: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
        }>;
        list: Readonly<{
            helpers: Readonly<{
                readonly kind: "choice";
                readonly initial: string;
                readonly values: readonly [
                    "faces",
                    "marks",
                    "hidden"
                ];
            }>;
            prices: Readonly<{
                readonly kind: "choice";
                readonly initial: string;
                readonly values: readonly [
                    "line",
                    "hint",
                    "both",
                    "hidden"
                ];
            }>;
            size: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            hintSize: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            priceSize: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            hintSeconds: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            color: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            selected: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            muted: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            price: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            divider: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            warning: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
        }>;
        strike: Readonly<{
            direction: Readonly<{
                readonly kind: "choice";
                readonly initial: string;
                readonly values: readonly [
                    "native",
                    "forward",
                    "reverse",
                    "odd",
                    "even"
                ];
            }>;
            goalPercent: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            height: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            perfect: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            edge: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            empty: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            muted: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
        }>;
        bubble: Readonly<{
            align: Readonly<{
                readonly kind: "choice";
                readonly initial: string;
                readonly values: readonly [
                    "left",
                    "center",
                    "right"
                ];
            }>;
            size: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            width: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            rows: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            padding: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            tail: Readonly<{
                readonly kind: "range";
                readonly initial: number;
                readonly min: number;
                readonly max: number;
            }>;
            color: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            background: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
            border: Readonly<{
                readonly kind: "color";
                readonly initial: string;
            }>;
        }>;
    }>;
    traceBoundary: typeof traceBoundary;
    partyCards: typeof partyCards;
    inventoryCards: typeof inventoryCards;
    paintInventoryCard: typeof paintInventoryCard;
    enemyPlacement: typeof enemyPlacement;
    enemySlots: typeof enemySlots;
    partyAnchor: typeof partyAnchor;
    partyPlacement: typeof partyPlacement;
    paintHealthNumber: typeof paintHealthNumber;
    paintTension: typeof paintTension;
    paintTensionFill: typeof paintTensionFill;
    paintTensionLabel: typeof paintTensionLabel;
    tensionMarks: typeof tensionMarks;
    tensionMarkLayout: typeof tensionMarkLayout;
    paintTensionMark: typeof paintTensionMark;
    tensionLayout: typeof tensionLayout;
    tensionLevel: typeof tensionLevel;
    tensionPoint: typeof tensionPoint;
    tensionRange: typeof tensionRange;
    paintStrike: typeof paintStrike;
    paintTarget: typeof paintTarget;
    paintTargetStat: typeof paintTargetStat;
    createStoryboard: typeof createStoryboard;
    scenePose: typeof scenePose;
    paintSceneTrack: typeof paintSceneTrack;
    paintEntry: typeof paintEntry;
    paintHelper: typeof paintHelper;
    paintDescription: typeof paintDescription;
    paintTargetCaption: typeof paintTargetCaption;
    captionSpace: typeof captionSpace;
    partyCardLayout: typeof partyCardLayout;
    lifeText: typeof lifeText;
    paintPartyLife: typeof paintPartyLife;
    paintPartyCard: typeof paintPartyCard;
    aimLayout: typeof aimLayout;
    paintAim: typeof paintAim;
    targetLayout: typeof targetLayout;
    paintTargetBadge: typeof paintTargetBadge;
    PaintLayer: typeof PaintLayer;
    actorMarkBox: typeof actorMarkBox;
    paintActorMark: typeof paintActorMark;
    actorIcons: readonly ("notice" | "note" | "doubt" | "heart" | "temper" | "sweat" | "dots" | "glint" | "idea" | "rest" | "cloud" | "smile")[];
    localMatrix: typeof localMatrix;
    actorBounds: typeof actorBounds;
    present: typeof present;
    drawActivity: typeof drawActivity;
    drawArena: typeof drawArena;
    soulHint: typeof soulHint;
    practiceFrame: typeof practiceFrame;
    titlePages: {
        readonly start: "user:title";
        readonly menu: "user:title/menu";
        readonly load: "user:title/files";
        readonly options: "user:title/options";
        readonly confirm: "user:title/confirm";
        readonly controls: "user:title/controls";
        readonly keyboard: "user:title/keyboard";
        readonly gamepad: "user:title/gamepad";
        readonly defaults: "user:title/defaults";
    };
    controlEvents: {
        readonly before: "user:controls/before";
        readonly after: "user:controls/after";
    };
    buttonLabel: typeof buttonLabel;
    keyLabel: typeof keyLabel;
    faceLabels: typeof faceLabels;
    paintFaceButtons: typeof paintFaceButtons;
    titleLayout: typeof titleLayout;
    titleHit: typeof titleHit;
    titlePanel: typeof titlePanel;
    paintTitle: typeof paintTitle;
    titleSky: typeof titleSky;
    savePoint: typeof savePoint;
    saveLayout: typeof saveLayout;
    saveHit: typeof saveHit;
    paintSavePoint: typeof paintSavePoint;
    drawParticles: typeof drawParticles;
    actionPose: typeof actionPose;
    sfx: typeof sfx;
    playEffect: typeof playEffect;
    composeLoop: typeof composeLoop;
    arrangeLoop: typeof arrangeLoop;
    sceneLoop: typeof sceneLoop;
    tempo: Readonly<{
        world: 99;
        battle: 146;
        boss: 168;
        quiet: 76;
        fair: 108;
        clatter: 174;
        ascent: 138;
        duskwing: 116;
        punchcard: 162;
        homebound: 82;
        buttonhole: 106;
        selvage: 156;
        firstlight: 84;
    }>;
    voiceBank: import("./index.ts").VoiceBank;
    voicePCM: typeof voicePCM;
    voices: readonly import("./index.ts").Voice[];
    decodeAudio: typeof decodeAudio;
    readSpriteAsset: typeof readSpriteAsset;
    reviseSprite: typeof reviseSprite;
    createSpriteAsset: typeof createSpriteAsset;
    spritePixels: typeof spritePixels;
    readArtBook: typeof readArtBook;
    drawAsset: typeof drawAsset;
    drawAssetRegion: typeof drawAssetRegion;
    prepareSprite: typeof prepareSprite;
    sampleSprite: typeof sampleSprite;
    sampleSpriteFrame: typeof sampleSpriteFrame;
    spriteBounds: typeof spriteBounds;
    spriteInkBounds: typeof spriteInkBounds;
    costumeFrame: typeof costumeFrame;
    artStyle: typeof artStyle;
    applyArt: typeof applyArt;
    costumeBounds: typeof costumeBounds;
    lookupArt: typeof lookupArt;
    npcCostume: typeof npcCostume;
    bindSpriteTrack: typeof bindSpriteTrack;
    watchUnitCues: typeof watchUnitCues;
    battleSlots: typeof battleSlots;
    fireBattleArt: typeof fireBattleArt;
    SpriteDirector: typeof SpriteDirector;
    drawSprite: typeof drawSprite;
    drawTiles: typeof drawTiles;
    fitLabel: typeof fitLabel;
    label: typeof label;
    SpriteCache: typeof SpriteCache;
    PixelFrames: typeof PixelFrames;
    PixelStage: typeof PixelStage;
    PixelModel: typeof PixelModel;
    pixelTexture: typeof pixelTexture;
    bakePixels: typeof bakePixels;
}>;
```

</details>

<a id="player-PluginKit"></a>

### `PluginKit`

来自 `project-ultra/player`

传给 ES 模块默认工厂的参数。

```ts
export type PluginKit = ReturnType<typeof pluginKit>;
```

<a id="player-PluginModule"></a>

### `PluginModule`

来自 `project-ultra/player`

单文件 ESM 可默认导出插件、插件数组或工厂。工厂可以在安装前异步准备资源。

```ts
export type PluginModule = engine.Plugin | readonly engine.Plugin[] | ((kit: PluginKit) => engine.Plugin | readonly engine.Plugin[] | Promise<engine.Plugin | readonly engine.Plugin[]>);
```

<a id="player-readPlugin"></a>

### `readPlugin`

来自 `project-ultra/player`

加载用户选择并信任的本地模块。模块在当前页面执行，拥有页面的脚本权限。

必须将依赖预打包为一个 ESM 文件。Blob URL 只在求值时存活，不自动存储或重新执行插件。

```ts
export function readPlugin(file: Blob): Promise<readonly engine.Plugin[]>;
```

## [src/player/plugin-pack.ts](../src/player/plugin-pack.ts)

<a id="player-PluginSource"></a>

### `PluginSource`

来自 `project-ultra/player`

一份已获分发许可的独立脚本。name 仅用于显示，ids 可锁定试装时工厂返回的插件及顺序。

```ts
export interface PluginSource {
  name: string;
  code: string;
  ids?: readonly string[];
}
```

<a id="player-readPluginSource"></a>

### `readPluginSource`

来自 `project-ultra/player`

选择文件后先读取 UTF-8 原文。不会执行脚本，也不存储文件系统句柄。

```ts
export function readPluginSource(file: File): Promise<PluginSource>;
```

<a id="player-pluginTag"></a>

### `pluginTag`

来自 `project-ultra/player`

将独立的可信模块写入专用数据节点。由构建器在入口脚本之前插入，导出时不求值。

- 参数 `files`　模块按选择顺序加载，插件依赖由 Game 的安装器统一排序。
- **返回值**　不含可执行脚本的 HTML 片段，无文件时为空字符串。

```ts
export function pluginTag(files: readonly PluginSource[]): string;
```

<a id="player-startPacked"></a>

### `startPacked`

来自 `project-ultra/player`

在可信的成品页面中执行打包时选择的模块，失败时清理播放器并展示原因。不得用于读取玩家提交的数据。

- 参数 `project`　原始项目，对象本身不会改变。
- 参数 `create`　建立播放器，尚不启动帧循环。
- 参数 `start`　完成启动，绑定页面输入、存档和帧循环。

```ts
export function startPacked(project: Project, create: (content: Project) => Player, start: (player: Player) => void): Promise<void>;
```

## [src/player/practice.ts](../src/player/practice.ts)

<a id="player-practiceFrame"></a>

### `practiceFrame`

来自 `project-ultra/player`

在一次真实的训练步进前后取样动作和接触，播放标准音效。重绘和静默定位不调用。

- **返回值**　本步受击次数，不含前面各帧。

```ts
export function practiceFrame(arena: Arena, step: () => void): number;
```

## [src/player/save/layout.ts](../src/player/save/layout.ts)

<a id="player-SavePage"></a>

### `SavePage`

来自 `project-ultra/player`

当前页的三条或更少存档摘要，槽位编号从零开始。

```ts
export interface SavePage {
  game: Game;
  id: string;
  title: string;
  selected: number;
  page: number;
  pages: number;
  files: readonly CheckpointInfo[];
  state: 'choose' | 'confirm' | CheckpointResult;
  storage?: boolean;
  time: number;
  location: (room: string) => string;
}
```

#### `storage`

提供寄存箱入口。

<a id="player-SaveLayout"></a>

### `SaveLayout`

来自 `project-ultra/player`

整个存档窗、每个可见存档、关闭和翻页的矩形，同时用于触摸。

```ts
export interface SaveLayout {
  box: Rect;
  rows: Rect[];
  back: Rect;
  storage?: Rect;
  previous?: Rect;
  next?: Rect;
}
```

<a id="player-saveLayout"></a>

### `saveLayout`

来自 `project-ultra/player`

与存档行数匹配的默认黑白窗口，当前页不超过三行。

```ts
export function saveLayout(page: SavePage): SaveLayout;
```

<a id="player-saveHit"></a>

### `saveHit`

来自 `project-ultra/player`

将指针转为当前页行号或窗口操作，留白区域不确认选择。

```ts
export function saveHit(layout: SaveLayout, point: Point): number | "back" | "previous" | "next" | "storage" | undefined;
```

## [src/player/save/point.ts](../src/player/save/point.ts)

<a id="player-SavePointOptions"></a>

### `SavePointOptions`

来自 `project-ultra/player`

存档点行为和自定义界面。名称可用

```ts
export interface SavePointOptions {
  id: string;
  title?: string;
  storage?: boolean | Omit<StorageOptions, 'id'>;
  location?: (room: string, game: Game) => string;
  layout?: (page: SavePage, base: SaveLayout) => SaveLayout;
  draw?: (c: Ink, page: SavePage, layout: SaveLayout, next: () => void) => void;
  sound?: false | ((cue: Cue) => void);
  start?: (activity: Activity) => void;
  end?: (result: ActivityEnd) => void;
}
```

#### `storage`

C 或点击打开寄存箱。省略时遵从项目入口设置，可按地点提供独立策略。

<a id="player-savePoint"></a>

### `savePoint`

来自 `project-ultra/player`

开启选槽、覆盖确认和完成提示。需要恢复体力时可在 start 使用 game.award。

```ts
export function savePoint(game: Game, options: SavePointOptions, owner?: GameScope): Activity;
```

## [src/player/save/view.ts](../src/player/save/view.ts)

<a id="player-paintSavePoint"></a>

### `paintSavePoint`

来自 `project-ultra/player`

绘制默认的地点、队伍体力、可见存档和覆盖提示。

```ts
export function paintSavePoint(c: Ink, view: SavePage, layout: SaveLayout): void;
```

## [src/player/sheet.ts](../src/player/sheet.ts)

<a id="player-SpriteOptions"></a>

### `SpriteOptions`

来自 `project-ultra/player`

缩放围绕原始帧锚点进行，再按需翻转。anchor 采用未裁切帧的宽高比例。

```ts
export interface SpriteOptions {
  scale?: number;
  anchor?: Readonly<Point>;
  flipX?: boolean;
  flipY?: boolean;
}
```

<a id="player-loadSprite"></a>

### `loadSprite`

来自 `project-ultra/player`

解码内联 PNG 或 WebP，避免把外部路径意外写入单页发行版。

```ts
export function loadSprite(src: string): Promise<HTMLImageElement>;
```

<a id="player-drawSprite"></a>

### `drawSprite`

来自 `project-ultra/player`

使用最近邻采样在整像素位置绘制一帧。透明空帧只占时间。

- 参数 `c`　目标画布。
- 参数 `image`　已加载的图集或离屏画布。
- 参数 `frame`　由 Animator.value 或 Animator.sample 提供的帧。
- 参数 `x`　脚底横坐标。
- 参数 `y`　脚底纵坐标。
- 参数 `options`　默认原尺寸，帧底边中央为锚点。

```ts
export function drawSprite(c: Ink, image: CanvasImageSource, frame: SpriteFrame, x: number, y: number, options?: SpriteOptions): void;
```

## [src/player/sound/effects.ts](../src/player/sound/effects.ts)

<a id="player-Cue"></a>

### `Cue`

来自 `project-ultra/player`

可触发的音效事件。talk 可按角色选择不同音区和波形。

```ts
export type Cue = keyof typeof patches | 'talk';
```

<a id="player-voiceBank"></a>

### `voiceBank`

来自 `project-ultra/player`

默认声库，可按编号替换任意合成声线或自录短音。

```ts
export const voiceBank: VoiceBank;
```

## [src/player/sound/music.ts](../src/player/sound/music.ts)

签名中使用的本地类型

```ts
type Track = keyof typeof tempo;
```

<a id="player-tempo"></a>

### `tempo`

来自 `project-ultra/player`

场景名和每分钟四分音符数。

```ts
export const tempo: Readonly<{
    world: 99;
    battle: 146;
    boss: 168;
    quiet: 76;
    fair: 108;
    clatter: 174;
    ascent: 138;
    duskwing: 116;
    punchcard: 162;
    homebound: 82;
    buttonhole: 106;
    selvage: 156;
    firstlight: 84;
}>;
```

<a id="player-MusicScene"></a>

### `MusicScene`

来自 `project-ultra/player`

off 停止配乐，保留界面与战斗音效。

```ts
export type MusicScene = keyof typeof tempo | 'off';
```

<a id="player-sceneLoop"></a>

### `sceneLoop`

来自 `project-ultra/player`

按需取得一份内置乐谱，供 arrangeLoop 按乐器编配。同曲复用同一份只读时间轴。

```ts
export function sceneLoop(track: Track): SynthScore;
```

## [src/player/sound/program.ts](../src/player/sound/program.ts)

签名中使用的本地类型

```ts
type Note = Readonly<{
    part: string;
    tone: Tone;
}>;
type Line = readonly Note[];
```

<a id="player-LoopOptions"></a>

### `LoopOptions`

来自 `project-ultra/player`

与内置配乐共用同一合成器，场景或事件可在下一步改变乐器音量。

```ts
export interface LoopOptions {
  bpm: number;
  steps: number;
  division?: number;
  repeatFrom?: number;
}
```

#### `bpm`

每分钟的拍数，20 至 400。

#### `steps`

包括前奏在内的总步数，1 至 8192。

#### `division`

每拍切成几步。默认 4，可用 3 表示三连音，范围 1 至 16。

#### `repeatFrom`

从第几步开始循环，默认第 0 步。在这之前的前奏只播放一次。

<a id="player-WriteTone"></a>

### `WriteTone`

来自 `project-ultra/player`

每个声部使用一个作者指定的名称，音长、延时和起音以秒计。

```ts
export type WriteTone = (step: number, part: string, ...tones: Tone[]) => void;
```

<a id="player-SynthScore"></a>

### `SynthScore`

来自 `project-ultra/player`

可用作场景配乐的只读谱面。由 composeLoop 或 arrangeLoop 创建。

```ts
export interface SynthScore extends Readonly<Required<LoopOptions>> {
  readonly unit: number;
  readonly lines: readonly Line[];
  readonly mix: Readonly<Record<string, number>>;
}
```

#### `unit`

每步的时长，单位为秒。

#### `lines`

编译好的音色层，前奏与循环共用一条时间轴。

#### `mix`

各个声部相对于原谱的音量，范围 0 至 1。

<a id="player-composeLoop"></a>

### `composeLoop`

来自 `project-ultra/player`

同步写入一首可循环的音乐，不需要音频设备。每次调用均创建一份独立的不可变乐谱。

- 参数 `options`　速度、步数、每拍步数和循环起点。
- 参数 `write`　接收排音函数和每步秒数。一个起音最多叠加 32 层，整首最多 32768 层。

```ts
export function composeLoop(options: LoopOptions, write: (at: WriteTone, unit: number) => void): SynthScore;
```

<a id="player-arrangeLoop"></a>

### `arrangeLoop`

来自 `project-ultra/player`

返回共用原时间轴的编配，未列出的声部维持原音量。切换编配时不中断节拍。

```ts
export function arrangeLoop(song: SynthScore, levels: Readonly<Record<string, number>>): SynthScore;
```

## [src/player/sound/recordings.ts](../src/player/sound/recordings.ts)

<a id="player-AudioTrack"></a>

### `AudioTrack`

来自 `project-ultra/player`

已解码的场景音乐。从 0 开始播放，首遍结束后只循环指定区间，时间单位为秒。

```ts
export interface AudioTrack {
  readonly buffer: AudioBuffer;
  readonly gain?: number;
  readonly loopStart?: number;
  readonly loopEnd?: number;
}
```

#### `gain`

相对配乐总线的音量，范围 0 至 1，默认 0.5。

#### `loopStart`

循环起点，默认 0。在此之前的前奏只播放一次。

#### `loopEnd`

循环终点，默认取缓冲长度。

<a id="player-Score"></a>

### `Score`

来自 `project-ultra/player`

预设场景名、静音、分声部乐谱或一段自有录音。

```ts
export type Score = MusicScene | AudioTrack | SynthScore;
```

<a id="player-AudioEffect"></a>

### `AudioEffect`

来自 `project-ultra/player`

录制的动作音。gain 为 0 至 1 的音量，rate 为 0.125 至 4 的播放倍率。

```ts
export type AudioEffect = Readonly<{
    buffer: AudioBuffer;
    gain?: number;
    rate?: number;
}>;
```

<a id="player-decodeAudio"></a>

### `decodeAudio`

来自 `project-ultra/player`

解码构建时内联的音频或本地文件的二进制数据，不请求网络或启动实时播放设备。

- 参数 `input`　音频文件的 Uint8Array、ArrayBuffer 或 Base64 数据 URL。浏览器需要支持其编码。
- 参数 `decoder`　可复用宿主已有的解码上下文，默认使用 48 kHz 离线设备。

```ts
export function decodeAudio(input: ArrayBuffer | Uint8Array | string, decoder?: BaseAudioContext): Promise<AudioBuffer>;
```

<a id="player-setEffect"></a>

### `setEffect`

来自 `project-ultra/player`

用已解码的录音替换一个事件音，仍由音效总线控制。对话音请使用 voiceBank。

- 参数 `cue`　事件 ID，例如 step。
- 参数 `clip`　省略时恢复该事件自带的合成音。

```ts
export function setEffect(cue: Exclude<Cue, 'talk'>, clip?: AudioEffect): void;
```

## [src/player/sound/synth.ts](../src/player/sound/synth.ts)

<a id="player-Tone"></a>

### `Tone`

来自 `project-ultra/player`

单个音色层。频率单位为赫兹，延迟、音长和起音单位为秒，声像范围为 -1 到 1。

```ts
export type Tone = readonly [
    wave: OscillatorType | 'noise' | 'chip',
    startHz: number,
    endHz: number,
    length: number,
    peak: number,
    delay?: number,
    pan?: number,
    attack?: number
];
```

## [src/player/sound/voice.ts](../src/player/sound/voice.ts)

<a id="player-Voice"></a>

### `Voice`

来自 `project-ultra/player`

每位说话者的声线，频率为 Hz，时间为秒，各配置独立生效。

```ts
export interface Voice {
  pitch: number;
  bend: number;
  formants: readonly [
      number,
      number
  ];
  breath: number;
  length: number;
  interval: number;
  steps: number;
  gain: number;
  ring?: readonly [
      hz: number,
      mix: number,
      decay: number
  ];
}
```

#### `pitch`

基频。

#### `bend`

音节末尾与起音的音高比值。

#### `formants`

声道共振峰。

#### `breath`

颗粒噪声的混合比例，0 至 1。

#### `length`

单个音节的时长。

#### `interval`

允许的最小音节起音间隔。

#### `steps`

数字颗粒的量化级数。

#### `gain`

最大振幅，0 至 1。

#### `ring`

可选的短促余响，依次为频率 Hz、混合强度 0~1、振幅衰减至 1/e 的秒数。

<a id="player-voices"></a>

### `voices`

来自 `project-ultra/player`

0~7 沿用初版编号，8~15 加入纸张、钟铃、磁带和深水音色。

```ts
export const voices: readonly Voice[];
```

<a id="player-voicePCM"></a>

### `voicePCM`

来自 `project-ultra/player`

生成一枚单声道短音。只用确定性的数值运算，允许离线试听和自动化校验。

```ts
export function voicePCM(v: Voice, variant?: number, rate?: number): Float32Array;
```

<a id="player-RecordedVoice"></a>

### `RecordedVoice`

来自 `project-ultra/player`

开发者录制的短音或多种音素，可以按字序轮播。

```ts
export interface RecordedVoice {
  samples: readonly AudioBuffer[];
  interval?: number;
  gain?: number;
  rates?: readonly number[];
}
```

#### `rates`

每个音节单独的播放速率，默认使用原速。

<a id="player-VoiceBank"></a>

### `VoiceBank`

来自 `project-ultra/player`

每个声库独立管理音色、语调循环、音节冷却和延迟合成的缓冲区。

```ts
export class VoiceBank {
  set(id: number, source: Voice | RecordedVoice): void;
  decode(id: number, context: BaseAudioContext, files: readonly ArrayBuffer[], options?: Omit<RecordedVoice, 'samples'>): Promise<void>;
  has(id: number): boolean;
  remove(id: number): void;
  reset(): void;
  play(bus: Bus, time: number, id: number): boolean;
}
```

#### `set`

注册一个合成音色或自有采样。相同编号再次注册时会替换旧音色。

#### `decode`

并行解码宿主传入的文件，不触发网络请求。全部成功后才替换现有声线。

#### `has`

明确区分已注册的声线与缺失时的默认音色，供作者工具预检。

#### `remove`

删除覆盖，编号不属于内置声线时回到默认音色。

#### `reset`

暂停或设备切换时清除节奏，不丢失作者注册的音色。

#### `play`

播放一个音节。限流期间返回 false，音节相位保持不变。

## [src/player/space/billboard.ts](../src/player/space/billboard.ts)

<a id="player-PixelTexture"></a>

### `PixelTexture`

来自 `project-ultra/player`

纹理按行存放原生 RGBA 字节顺序的像素。可从画布或自定义调色板一次制成。

```ts
export interface PixelTexture {
  width: number;
  height: number;
  pixels: Uint32Array;
}
```

<a id="player-BillboardOptions"></a>

### `BillboardOptions`

来自 `project-ultra/player`

归一化锚点默认在脚底中央。scale 为原始贴图一个像素对应的世界长度。

```ts
export interface BillboardOptions {
  scale?: number;
  anchorX?: number;
  anchorY?: number;
  flip?: boolean;
  cutoff?: number;
  source?: SpriteFrame;
  opacity?: number;
  depthAt?: Position3;
  upright?: boolean;
  through?: string;
  overlay?: boolean;
}
```

#### `cutoff`

透明度低于此值的像素可穿透，范围 1 到 255。

#### `source`

共享图集中的像素裁片。存在 trim 时锚点和镜像以未裁切的原始帧为准。

#### `opacity`

设为 0 至 1 时按源透明度与底图混合，未给出时仍沿用直接写入。

#### `depthAt`

用参考点的深度决定遮挡与拾取，图像位置和缩放仍由锚点决定。

#### `upright`

从指定的参考点向上竖起深度平面，让人物头顶挡住背后的墙面。

#### `through`

允许阴影或脚下的衣摆盖过指定底图。

#### `overlay`

绘制时忽略已有深度，仍向后续绘制提供自己的深度。

<a id="player-pixelTexture"></a>

### `pixelTexture`

来自 `project-ultra/player`

从离散像素图案生成纹理。没有调色板条目的字符保持透明，0x000000 仍是实心黑色。

```ts
export function pixelTexture(rows: readonly string[], palette: Readonly<Record<string, number>>): PixelTexture;
```

<a id="player-bakePixels"></a>

### `bakePixels`

来自 `project-ultra/player`

将一次 Canvas 画笔输出转为可复用的角色帧。建议按动画帧缓存，避免每次绘制都读回像素。

```ts
export function bakePixels(width: number, height: number, draw: (c: Ink) => void): PixelTexture;
```

## [src/player/space/frames.ts](../src/player/space/frames.ts)

<a id="player-PixelFrames"></a>

### `PixelFrames`

来自 `project-ultra/player`

给同尺寸的行走帧、怪物姿势或插件物件生成纹理。首次绘制才创建画布。

```ts
export class PixelFrames<K = string> {
  readonly width: number;
  readonly height: number;
  readonly capacity: number;
  constructor(width: number, height: number, capacity?: number);
  get size(): number;
  invalidate(key: K): boolean;
  clear(): void;
  draw(key: K | undefined, paint: (c: Ink) => void): PixelTexture;
}
```

#### `size`

当前缓存帧数。

#### `invalidate`

主动淘汰某个造型。

#### `clear`

释放缓存的纹理和临时画布。

#### `draw`

传入 undefined 每次重绘。每个缓存键只应代表同一个造型，不要用连续的时间作键。

## [src/player/space/material.ts](../src/player/space/material.ts)

签名中使用的本地类型

```ts
export type Orientation = 'flip' | 'turn';
```

<a id="player-FaceMaterial"></a>

### `FaceMaterial`

来自 `project-ultra/player`

各面可用 0xRRGGBB 或共享纹理。裁片与重复次数使用 surface 的坐标。

```ts
export type FaceMaterial = number | (SurfaceStyle & {
    texture: PixelTexture;
});
```

<a id="player-BoxSkin"></a>

### `BoxSkin`

来自 `project-ultra/player`

未指定的面沿用长方体的配色回退顺序。贴图正面朝外，顶面与地图同向。

```ts
export type BoxSkin = {
    [K in keyof FaceColors]: FaceMaterial;
};
```

## [src/player/space/model.ts](../src/player/space/model.ts)

<a id="player-PixelGeometry"></a>

### `PixelGeometry`

来自 `project-ultra/player`

与 PixelStage 共用造型接口。face 接受按边界排列的凸平面，box 的 size 为正。

```ts
export interface PixelGeometry {
  face(points: readonly Position3[], color: number, id?: string): void;
  box(min: Point3, size: Point3, colors: BoxSkin | number, id?: string): void;
}
```

<a id="player-ModelGeometry"></a>

### `ModelGeometry`

来自 `project-ultra/player`

绘制可复用的立体像素模型。把一个平面看作贴图的左上角及两条边。

```ts
export interface ModelGeometry extends PixelGeometry {
  surface(plane: Surface, texture: PixelTexture, id?: string, style?: SurfaceStyle): void;
}
```

<a id="player-ModelOptions"></a>

### `ModelOptions`

来自 `project-ultra/player`

缺省时使用模型原始坐标、颜色和各部件拾取名。color 返回 null 时略过此面。

```ts
export interface ModelOptions {
  transform?: Transform3;
  id?: string;
  color?: (rgb: number, part?: string) => number | null;
  material?: (paint: Readonly<FaceMaterial>, part?: string) => FaceMaterial | null;
}
```

#### `material`

对每个盒面和贴图平面换材质，返回 null 隐藏。返回的纯色仍经过 color。

<a id="player-PixelModel"></a>

### `PixelModel`

来自 `project-ultra/player`

复用三维造型。顶点和颜色在构造时复制，draw 不保存对场景、相机或实例的引用。

```ts
export class PixelModel {
  constructor(build: (shape: ModelGeometry) => void);
  draw(stage: PixelStage, options?: ModelOptions): void;
}
```

#### `draw`

在当前深度缓冲上绘制一个实例。每个面单独判断遮挡，近面相交仍进行完整裁切。

## [src/player/space/stage.ts](../src/player/space/stage.ts)

<a id="player-FaceColors"></a>

### `FaceColors`

来自 `project-ultra/player`

长方体按面设置 0xRRGGBB。顶面 z 最大，front 面的 y 最大，right 面的 x 最大。

```ts
export interface FaceColors {
  top: number;
  bottom?: number;
  left?: number;
  right?: number;
  front?: number;
  back?: number;
}
```

<a id="player-PixelHit"></a>

### `PixelHit`

来自 `project-ultra/player`

视口内实际显示的像素、命中的对象名和三维交点。无标识的遮挡物也会挡住后面的拾取。

```ts
export interface PixelHit {
  id?: string;
  screen: Point;
  world: Point3;
  depth: number;
}
```

<a id="player-PixelStage"></a>

### `PixelStage`

来自 `project-ultra/player`

可嵌入 Canvas 的低分辨率三维场景。深度缓冲使同一张贴图能同时出现在栏杆前后。

```ts
export class PixelStage {
  readonly width: number;
  readonly height: number;
  readonly pixel: number;
  constructor(width?: number, height?: number, pixel?: number);
  get pixels(): Uint32Array<ArrayBufferLike>;
  get camera(): Projection;
  begin(camera: Projection, background?: number): void;
  beginFrom(base: PixelStage): void;
  face(points: readonly Position3[], color: number, id?: string): void;
  box(min: Point3, size: Point3, colors: BoxSkin | number, id?: string): void;
  surface(plane: Surface, texture: PixelTexture, id?: string, style?: SurfaceStyle): void;
  sprite(at: Position3, texture: PixelTexture, id?: string, options?: BillboardOptions): void;
  pick(x: number, y: number): PixelHit | undefined;
  visibleBounds(id: string): {
      x: number;
      y: number;
      w: number;
      h: number;
  } | undefined;
  present(c: Ink, x?: number, y?: number): void;
}
```

#### `constructor`

宽高为逻辑画布尺寸，pixel 为一个场景像素覆盖的边长。默认分辨率为 384 × 216。

#### `pixels`

原始 RGBA 像素，缓冲在所有帧间复用。

#### `camera`

整帧共用的镜头，拾取也使用这份快照。

#### `begin`

清理上一帧。省略底色即可在场景下方使用其他画笔绘制天空。

#### `beginFrom`

从预绘制场景开始一帧。复制相机、颜色、深度和拾取信息，后续绘制不会改变原场景。

#### `face`

绘制凸平面。深度相等时最后绘制的像素优先。

#### `box`

以最小坐标和三个方向的长度绘制长方体，各面共享同一可选对象 ID。

#### `surface`

给地面、斜坡、墙面或活动布景贴上像素图。方向、裁片和重复次数互相独立。

#### `sprite`

面向镜头的透明像素贴图。避开无效深度，按脚底和其他几何体逐像素判遮挡。

#### `pick`

用最后一帧的深度和 ID 返回命中对象，坐标相对当前视口左上角。

#### `visibleBounds`

按拾取编号返回当前可见像素的最小外接矩形。单位是画布逻辑像素。

与 pick 共用本帧深度和遮挡结果。完全透明、离屏或全部被遮住时返回 undefined。
在需要放置标签或对焦时调用。仅扫描一次编号缓冲，不读取画布或重绘模型。

#### `present`

把低分辨率缓冲贴入任意画布，遵守调用者的裁剪、缩放与透明度。

## [src/player/space/surface.ts](../src/player/space/surface.ts)

<a id="player-Surface"></a>

### `Surface`

来自 `project-ultra/player`

at 是纹理左上角，across 和 down 是两条边向量。交换方向可用于镜像。

```ts
export interface Surface {
  at: Point3;
  across: Point3;
  down: Point3;
}
```

<a id="player-SurfaceStyle"></a>

### `SurfaceStyle`

来自 `project-ultra/player`

source 是像素图集上的整数裁片。透明像素不会写入深度或覆盖可拾取对象。

```ts
export interface SurfaceStyle {
  source?: SpriteFrame;
  cutoff?: number;
  opacity?: number;
  repeatX?: number;
  repeatY?: number;
}
```

#### `source`

图集裁片。存在 trim 时平铺周期保留原始帧的透明边缘。

#### `opacity`

指定时按源图 alpha 混合，0 表示完全穿透。省略时保留逐像素原色。

#### `repeatX`

沿两条边平铺的次数，1 表示刚好铺满。

## [src/player/space/switch.ts](../src/player/space/switch.ts)

<a id="player-ViewSwitchStyle"></a>

### `ViewSwitchStyle`

来自 `project-ultra/player`

换机位按钮的屏幕范围与配色。隐藏后不再接收点击。

```ts
export interface ViewSwitchStyle extends Rect {
  hidden?: boolean;
  accent?: string;
  border?: string;
  fill?: string;
}
```

<a id="player-ViewSwitchContext"></a>

### `ViewSwitchContext`

来自 `project-ultra/player`

当前房间相机及可轮换的机位。index 从 0 开始，不在候选中时为 -1。

```ts
export interface ViewSwitchContext {
  game: Game;
  view: WorldCamera;
  keys: readonly string[];
  index: number;
}
```

<a id="player-ViewSwitch"></a>

### `ViewSwitch`

来自 `project-ultra/player`

样式插件处理后的按钮，绘制与触摸命中共用同一矩形。

```ts
export interface ViewSwitch extends ViewSwitchContext {
  style: ViewSwitchStyle;
}
```

<a id="player-ViewSwitchPanel"></a>

### `ViewSwitchPanel`

来自 `project-ultra/player`

提交给换机位按钮画笔的布局、画布与当前投影。

```ts
export interface ViewSwitchPanel extends ViewSwitch {
  c: Ink;
  camera: Projection;
}
```

<a id="player-viewSwitch"></a>

### `viewSwitch`

来自 `project-ultra/player`

解析地图上的换机位按钮。对白、商店、战斗或不足两个候选时不显示。

```ts
export function viewSwitch(game: Game, view: WorldCamera): ViewSwitch | undefined;
```

<a id="player-switchHit"></a>

### `switchHit`

来自 `project-ultra/player`

左半边切到上一个镜头，右半边前进。

```ts
export function switchHit(button: ViewSwitch | undefined, p: Point): 1 | -1 | undefined;
```

<a id="player-paintViewSwitch"></a>

### `paintViewSwitch`

来自 `project-ultra/player`

中间图标直接投影一个小平面。旋转和过渡可以从控制器上读出。

```ts
export function paintViewSwitch({ c, camera, keys, index, style }: ViewSwitchPanel): void;
```

<a id="player-drawViewSwitch"></a>

### `drawViewSwitch`

来自 `project-ultra/player`

画到 HUD，插件可用 layers.viewSwitch 按视口替换整个控件。

```ts
export function drawViewSwitch(c: Ink, button: ViewSwitch | undefined, camera: Projection): void;
```

## [src/player/sprite-art.ts](../src/player/sprite-art.ts)

<a id="player-SpriteRequest"></a>

### `SpriteRequest`

来自 `project-ultra/player`

依次尝试一组姿势。seconds 是动作局部秒数，progress 可用于将一个完整周期对齐到出招阶段。

```ts
export interface SpriteRequest {
  name: string;
  seconds?: number;
  progress?: number;
  mirror?: boolean;
  walkPixels?: number;
  runPixels?: number;
}
```

#### `walkPixels`

当前连续位移中的步行里程。与 runPixels 配对用于运动采样。

#### `runPixels`

当前连续位移中的跑步里程。

<a id="player-AssetStyle"></a>

### `AssetStyle`

来自 `project-ultra/player`

每个对象的绘制参数。同一图集可以有不同的名称映射、翻转、速度与缩放。

```ts
export interface AssetStyle extends SpriteOptions {
  aliases?: Readonly<Record<string, string>>;
  rate?: number;
  walkCycle?: number;
  runCycle?: number;
  fit?: {
      w: number;
      h: number;
  };
}
```

#### `walkCycle`

对带里程的请求，指定走完一次循环所需的逻辑像素数。优先于时间倍率。

#### `runCycle`

奔跑周期距离，为 0 时继承步行值。

#### `fit`

scale 未指定时，按未裁切帧在此区域内等比缩放。放大时取整数像素倍数。

<a id="player-SpriteSample"></a>

### `SpriteSample`

来自 `project-ultra/player`

已选中的动作、单帧和实际绘制参数。可供调试、点击检测和自定义层复用。

```ts
export interface SpriteSample {
  name: string;
  frame: SpriteFrame;
  seconds: number;
  turns?: number;
  options: SpriteOptions;
}
```

#### `turns`

按里程取样时保留完整圈数，供逻辑步查询跨过的标记。

<a id="player-spriteCues"></a>

### `spriteCues`

来自 `project-ultra/player`

查询连续两次里程取样之间跨过的帧标记。只在逻辑步调用，绘制或暂停时不派发。

```ts
export function spriteCues(asset: SpriteAsset, pick: Pick<SpriteSample, 'name' | 'turns'>, from?: number): import("../engine/animation.ts").CycleCue[];
```

<a id="player-prepareSprite"></a>

### `prepareSprite`

来自 `project-ultra/player`

在加载场景内预热共享纹理。不会改变动作或逻辑时钟。

```ts
export function prepareSprite(asset: SpriteAsset): void;
```

<a id="player-spriteBounds"></a>

### `spriteBounds`

来自 `project-ultra/player`

以未裁切帧的最大画幅计算整套动作的稳定矩形，坐标相对于绘图锚点。

与 drawAsset 共用缩放和整像素规则。透明留白也参与计算，帧切换不会使头顶标记抖动。

```ts
export function spriteBounds(asset: SpriteAsset, style?: AssetStyle): {
    x: number;
    y: number;
    w: number;
    h: number;
};
```

<a id="player-sampleSprite"></a>

### `sampleSprite`

来自 `project-ultra/player`

选择第一个可用的动作。若都缺失，按 idle、default、首个标签的顺序回退。

每个请求可有不同的时钟。缺少受击图时，回退到待机图也能继续原本的呼吸节奏。

```ts
export function sampleSprite(asset: SpriteAsset, poses: readonly SpriteRequest[], time: number, style?: AssetStyle): SpriteSample;
```

<a id="player-sampleSpriteFrame"></a>

### `sampleSpriteFrame`

来自 `project-ultra/player`

直接按动作名和秒数采样一帧。适合已经选择好动作、需要大量重复绘制的弹体或粒子。

```ts
export function sampleSpriteFrame(asset: SpriteAsset, name: string, time: number): SpriteFrame;
```

<a id="player-drawAssetRegion"></a>

### `drawAssetRegion`

来自 `project-ultra/player`

将图集内的源矩形按两轴独立缩放到目标矩形，保持像素采样和调用方的画布状态。

源区使用图集像素。目标区使用当前画布坐标，允许预先变换原点和角度。零面积不绘制。

```ts
export function drawAssetRegion(c: Ink, asset: SpriteAsset, source: Readonly<Rect>, dest: Readonly<Rect>): void;
```

<a id="player-drawAsset"></a>

### `drawAsset`

来自 `project-ultra/player`

在给定脚底或锚点绘制一帧。多个角色共享纹理和动画数据，姿势与时间互不影响。

```ts
export function drawAsset(c: Ink, asset: SpriteAsset, x: number, y: number, poses: readonly SpriteRequest[], time: number, style?: AssetStyle): SpriteSample;
```

## [src/player/sprite-bounds.ts](../src/player/sprite-bounds.ts)

<a id="player-spriteInkBounds"></a>

### `spriteInkBounds`

来自 `project-ultra/player`

读取整段动作中非透明区域的并集。可用来定位标签、按钮或粒子发射点。

- 参数 `name`　实际动作名。已有 sampleSprite 结果时传入 name 和 options 即可。
- **返回值**　相对锚点的逻辑像素矩形。完全透明的动作返回 undefined，非整数缩放向外取整。

```ts
export function spriteInkBounds(asset: SpriteAsset, name: string, options?: SpriteOptions): Rect | undefined;
```

## [src/player/sprite-track.ts](../src/player/sprite-track.ts)

<a id="player-SpriteAxis"></a>

### `SpriteAxis`

来自 `project-ultra/player`

平移用当前空间的像素，角度用弧度，缩放与透明度使用倍率。

```ts
export type SpriteAxis = 'x' | 'y' | 'angle' | 'scale' | 'opacity';
```

<a id="player-SpriteTrackOptions"></a>

### `SpriteTrackOptions`

来自 `project-ultra/player`

可在与自动姿势相同的目标上临时安装有事件标记的演出，包含该对象的继承目标。

```ts
export interface SpriteTrackOptions extends Omit<PoseOptions<SpriteAxis>, 'angles' | 'clips'> {
  slots: readonly string[];
  priority?: number;
  oneShot?: boolean;
  style?: SpriteOptions;
  finish?: 'hold' | 'release';
  transform?: (clip: string, index: number, frame: Readonly<SpriteFrame>) => Partial<Pose<SpriteAxis>>;
  when?: (view: Readonly<CostumeView>, track: PoseTrack<SpriteAxis>) => boolean;
}
```

#### `oneShot`

临时反应只播放一轮，忽略片段的 repeat 和 next。

#### `finish`

完成后保持最后一帧或把绘制交还给下一层。另一段 play 可随时接管。默认保持。

#### `transform`

只在安装时读取各个姿势。相邻变换按每一帧的缓动插值，图像离散切换。

#### `when`

只影响可见性，不会消耗逻辑时间。

<a id="player-bindSpriteTrack"></a>

### `bindSpriteTrack`

来自 `project-ultra/player`

播放带标记、排队、插值和快照的原画。返回原生 PoseTrack，支持现有动画事件与 effects。

phases 与 PoseTrack 一致。指定时跟随对应逻辑步，否则由宿主显式 step。一个轨道的所有目标共享一个游标，重复绘制不触发 cue。

```ts
export function bindSpriteTrack(owner: GameScope, input: SpriteAsset, options: SpriteTrackOptions): PoseTrack<SpriteAxis>;
```

## [src/player/storage.ts](../src/player/storage.ts)

<a id="player-localSlots"></a>

### `localSlots`

来自 `project-ultra/player`

为一个作品接入本地 JSON 存储。默认三个槽位，编号从零开始。

```ts
export function localSlots(project: string, slots?: number, selected?: () => number): CheckpointStore;
```

## [src/player/storage/box.ts](../src/player/storage/box.ts)

<a id="player-StorageOptions"></a>

### `StorageOptions`

来自 `project-ultra/player`

默认每次移动一件。可自定绘制、热区、音效、是否显示或禁止某种物品。

```ts
export interface StorageOptions extends StorageRules {
  layout?: (page: StoragePage, base: StorageLayout) => StorageLayout;
  draw?: (c: Ink, page: StoragePage, layout: StorageLayout, next: () => void) => void;
  sound?: false | ((cue: Cue) => void);
  start?: (activity: Activity) => void;
  end?: (result: ActivityEnd) => void;
}
```

<a id="player-storageBox"></a>

### `storageBox`

来自 `project-ultra/player`

开启寄存活动。地图或上级活动暂停，退出后原位继续。可将存档点的作用域作为 owner。

```ts
export function storageBox(game: Game, options: StorageOptions, owner?: GameScope): Activity;
```

## [src/player/storage/contents.ts](../src/player/storage/contents.ts)

<a id="player-StorageRules"></a>

### `StorageRules`

来自 `project-ultra/player`

寄存地点的筛选参数。filter 返回 false 隐藏一行，block 返回原因时可查看但不可转移。

```ts
export interface StorageRules {
  id: string;
  title?: Text;
  claimsOnly?: boolean;
  filter?: (row: StorageSelection) => boolean;
  block?: (row: StorageSelection) => Text | undefined;
}
```

## [src/player/storage/layout.ts](../src/player/storage/layout.ts)

<a id="player-StorageRow"></a>

### `StorageRow`

来自 `project-ultra/player`

一行物品快照。key 同时含物品编号与来源，不会把补领误当成取回。

```ts
export interface StorageRow extends StorageSelection {
  readonly key: string;
  readonly label: string;
  readonly description: string;
  readonly blocked?: Text;
}
```

<a id="player-StorageColumn"></a>

### `StorageColumn`

来自 `project-ultra/player`

每列独立记住焦点和翻页位置。index 为整列中的位置。

```ts
export interface StorageColumn {
  readonly rows: readonly StorageRow[];
  readonly space: Space;
  readonly index: number;
  readonly page: number;
  readonly pages: number;
}
```

<a id="player-StoragePage"></a>

### `StoragePage`

来自 `project-ultra/player`

当前寄存活动的只读视图，0 表示左列。

```ts
export interface StoragePage {
  readonly game: Game;
  readonly id: string;
  readonly title: string;
  readonly time: number;
  readonly current: 0 | 1;
  readonly columns: readonly [
      StorageColumn,
      StorageColumn
  ];
  readonly notice?: Text;
  readonly claimsOnly: boolean;
}
```

#### `claimsOnly`

仅补领时右列隐藏寄存数据。

<a id="player-StorageTrack"></a>

### `StorageTrack`

来自 `project-ultra/player`

单列当前可见的行和翻页按钮。

```ts
export interface StorageTrack {
  head: Rect;
  rows: Rect[];
  previous?: Rect;
  next?: Rect;
}
```

<a id="player-StorageLayout"></a>

### `StorageLayout`

来自 `project-ultra/player`

一页的默认画框、提示区、关闭键和两列热区。

```ts
export interface StorageLayout {
  box: Rect;
  tracks: [
      StorageTrack,
      StorageTrack
  ];
  back: Rect;
  hint: Rect;
}
```

<a id="player-storageLayout"></a>

### `storageLayout`

来自 `project-ultra/player`

生成与可见行数对应的画框。自定义布局可移动任意一行或操作。

```ts
export function storageLayout(view: StoragePage): StorageLayout;
```

<a id="player-storageHit"></a>

### `storageHit`

来自 `project-ultra/player`

只在真实行、列标题、关闭或翻页按钮内响应按压。空白区域不提交交易。

```ts
export function storageHit(layout: StorageLayout, point: Point): "back" | {
    column: 0 | 1;
    turn: number;
    line?: undefined;
} | {
    column: 0 | 1;
    line: number;
    turn?: undefined;
} | undefined;
```

## [src/player/storage/view.ts](../src/player/storage/view.ts)

<a id="player-paintStorage"></a>

### `paintStorage`

来自 `project-ultra/player`

绘制一次寄存界面。重绘不提交交易，布局可独立替换。

```ts
export function paintStorage(c: Ink, v: StoragePage, layout: StorageLayout): void;
```

## [src/player/store/counter.ts](../src/player/store/counter.ts)

<a id="player-nightCounter"></a>

### `nightCounter`

来自 `project-ultra/player`

自带的原绘掌柜，可在选项 scene 中先绘制再叠加装饰。原点为全画布左上角。

```ts
export function nightCounter(c: Ink, v: StoreView): void;
```

## [src/player/store/front.ts](../src/player/store/front.ts)

<a id="player-storefront"></a>

### `storefront`

来自 `project-ultra/player`

为已打开的商店叠加店主界面。活动跟随店铺关闭、切换场景或插件卸载自动释放。

```ts
export function storefront(g: Game, options?: StorefrontOptions, owner?: GameScope): Activity | undefined;
```

<a id="player-shopkeepers"></a>

### `shopkeepers`

来自 `project-ultra/player`

为指定商店装配店主。进入商店、载入店内存档、运行中安装时均生效。

```ts
export function shopkeepers(shops: Readonly<Record<string, StorefrontOptions>>, id?: string): Plugin;
```

## [src/player/store/layout.ts](../src/player/store/layout.ts)

<a id="player-storeLayout"></a>

### `storeLayout`

来自 `project-ultra/player`

默认版式每屏五项，行数可由自定义布局改变。

```ts
export function storeLayout(): StoreLayout;
```

<a id="player-storeHit"></a>

### `storeHit`

来自 `project-ultra/player`

触摸选择只在当前模式有效。确认页上点击背后的商品不会继续交易。

```ts
export function storeHit(v: StoreView, p: Point): number | "back" | "previous" | "next" | "yes" | "no" | "more" | undefined;
```

## [src/player/store/model.ts](../src/player/store/model.ts)

<a id="player-StoreTopic"></a>

### `StoreTopic`

来自 `project-ultra/player`

可按剧情进度生成台词，正文支持地图对白的速度、颜色、表情和停顿标记。

```ts
export interface StoreTopic {
  id: string;
  label: Text;
  lines: readonly Text[] | ((game: Game) => readonly Text[]);
  visible?: (game: Game) => boolean;
  read?: (game: Game) => boolean;
  voice?: number;
  heard?: (game: Game) => void;
}
```

#### `heard`

在玩家确认读完最后一页之后执行，适合写入进度。

<a id="player-StoreRecipe"></a>

### `StoreRecipe`

来自 `project-ultra/player`

一次可重复使用的加工服务，与地图逻辑和背包共用资源结算。

```ts
export interface StoreRecipe {
  id: string;
  label: Text;
  hint?: Text;
  trade: Exchange | ((game: Game) => Exchange);
  done?: (game: Game) => void;
  visible?: (game: Game) => boolean;
}
```

#### `done`

只有真正完成整笔交换才执行。

<a id="player-StoreActions"></a>

### `StoreActions`

来自 `project-ultra/player`

自定义行可嵌入新分页、临时活动和带回调的店主对白。

```ts
export interface StoreActions {
  readonly game: Game;
  readonly activity: Activity;
  open(page: string): void;
  say(lines: readonly Text[], heard?: (game: Game) => void, voice?: number): void;
  notice(text: Text): void;
  leave(): void;
}
```

<a id="player-StoreRow"></a>

### `StoreRow`

来自 `project-ultra/player`

key 在本页内唯一。confirm 存在时先展示问题，token 标识同一组条件。

```ts
export interface StoreRow {
  key: string;
  label: Text;
  meta?: Text;
  detail?: Text;
  blocked?: Text;
  stock?: number;
  confirm?: {
      question: Text;
      token: string;
  };
  select: (actions: StoreActions) => boolean | void;
}
```

<a id="player-StoreRules"></a>

### `StoreRules`

来自 `project-ultra/player`

所有页面包括作者添加的页面，都按相同规则检查当前选择。

```ts
export interface StoreRules {
  greeting?: Text;
  topics?: readonly StoreTopic[];
  recipes?: readonly StoreRecipe[];
  storage?: boolean;
  voice?: number;
  speed?: number;
  rows?: (game: Game, page: string, rows: readonly StoreRow[]) => readonly StoreRow[];
}
```

#### `rows`

纯函数。可重排行、调整说明、隐藏原有动作或从头定义新页。

<a id="player-StoreLayout"></a>

### `StoreLayout`

来自 `project-ultra/player`

画笔与输入共用命中矩形。scene 是上半部的店铺画面。

```ts
export interface StoreLayout {
  scene: Rect;
  list: Rect;
  info: Rect;
  back: Rect;
  previous: Rect;
  next: Rect;
  rows: readonly Rect[];
  body: Rect;
  yes: Rect;
  no: Rect;
  more: Rect;
}
```

<a id="player-StoreView"></a>

### `StoreView`

来自 `project-ultra/player`

当前页渲染快照。index 为全局行号，first 为本屏第一行。

```ts
export interface StoreView {
  game: Game;
  id: string;
  time: number;
  page: string;
  title: string;
  rows: readonly StoreRow[];
  index: number;
  first: number;
  layout: StoreLayout;
  mode: 'list' | 'detail' | 'talk' | 'confirm';
  selection?: StoreSelection;
  yes: boolean;
  letters: readonly Letter[];
  shown: number;
  speaking: boolean;
  face?: string;
  complete: boolean;
  part: number;
  parts: number;
  notice?: string;
}
```

#### `mode`

模式包括列表、检查清单、口头对白和确认。

<a id="player-StorefrontOptions"></a>

### `StorefrontOptions`

来自 `project-ultra/player`

默认店面可整幅替换，也可只画场景。分辨率为 768×432。

```ts
export interface StorefrontOptions extends StoreRules {
  scene?: (c: Ink, view: StoreView) => void;
  draw?: (c: Ink, view: StoreView, paint: () => void) => void;
  layout?: (game: Game, page: string) => StoreLayout;
  font?: string;
  size?: number;
  keepParagraphs?: boolean;
  sound?: (cue: Cue, voice?: number) => void;
  measure?: (value: string, font: string) => number;
}
```

#### `keepParagraphs`

默认把空行分隔的短段完整放在同一页，关闭后可以跨页续读。

#### `measure`

自定义宿主可提供实际字体测量函数。

## [src/player/store/pages.ts](../src/player/store/pages.ts)

<a id="player-storeRows"></a>

### `storeRows`

来自 `project-ultra/player`

生成一次店主选单。扩展行缺键、重复或不可执行时，保留内置页面并写入诊断。

```ts
export function storeRows(g: Game, rules: StoreRules, page: string): readonly StoreRow[];
```

## [src/player/store/view.ts](../src/player/store/view.ts)

<a id="player-paintStore"></a>

### `paintStore`

来自 `project-ultra/player`

画一次完整店面，不执行选项脚本和结算。

```ts
export function paintStore(c: Ink, v: StoreView, o?: StorefrontOptions): void;
```

## [src/player/story.ts](../src/player/story.ts)

<a id="player-Theme"></a>

### `Theme`

来自 `project-ultra/player`

主界面传入可选的头像绘制器与场景音乐选择规则。

```ts
export type Theme = Skin & {
    portrait?: Portrait;
    dialogue?: DialogueTheme;
    scene?: (id: string, game: Game) => Cutscene<Ink> | undefined;
    score?: (game: Game, fallback: MusicScene, battle?: Game['battle']) => Score | undefined;
    worldMusic?: (game: Game) => 'world' | 'quiet';
};
```

## [src/player/storyboard.ts](../src/player/storyboard.ts)

<a id="player-SceneMotion"></a>

### `SceneMotion`

来自 `project-ultra/player`

画面和声音共用的时间区间。坐标以画面中心为默认起点，缩放和透明度用百分数。

```ts
export interface SceneMotion {
  at: number;
  duration: number;
  x?: number;
  y?: number;
  toX?: number;
  toY?: number;
  bendX?: number;
  bendY?: number;
  tangent?: boolean;
  zoom?: number;
  endZoom?: number;
  angle?: number;
  endAngle?: number;
  alpha?: number;
  fadeIn?: number;
  fadeOut?: number;
  ease?: 'linear' | 'smooth' | 'in' | 'out';
  cue?: string;
  sound?: Cue;
}
```

#### `bendX`

相对两端连线中点的水平、垂直偏移。二次曲线经过该点，正 Y 朝下，单位为画面像素。

#### `tangent`

使用轨迹切线作基础角度。默认以向右为正面，已水平翻转的图像以向左为正面。

<a id="player-SceneTrack"></a>

### `SceneTrack`

来自 `project-ultra/player`

一个分镜片段。后声明的画面覆盖在前面，cue 只触发事件。

```ts
export type SceneTrack<T = Text> = SceneMotion & ({
    kind: 'plate';
    w?: number;
    h?: number;
    color?: string;
} | {
    kind: 'sprite';
    source: string;
    clip: string;
    flip?: boolean;
} | {
    kind: 'caption';
    text: T;
    color?: string;
    size?: number;
    width?: number;
    align?: 'left' | 'center' | 'right';
    font?: string;
} | {
    kind: 'cue';
});
```

<a id="player-Storyboard"></a>

### `Storyboard`

来自 `project-ultra/player`

未指定底色时保留下方场景。可以将多个片段叠在同一时间区间。

```ts
export interface Storyboard<T = Text> {
  background?: string;
  tracks: readonly SceneTrack<T>[];
}
```

<a id="player-scenePose"></a>

### `scenePose`

来自 `project-ultra/player`

弧度旋转、缩放倍数和 0 到 1 的透明度可直接传给画布。

```ts
export function scenePose(track: Readonly<SceneMotion>, progress: number): {
    x: number;
    y: number;
    scale: number;
    angle: number;
    alpha: number;
};
```

<a id="player-SceneTrackView"></a>

### `SceneTrackView`

来自 `project-ultra/player`

每次采样独立创建的轨道视图。进度为线性比例，elapsed 是本轨已经过的毫秒。

```ts
export interface SceneTrackView {
  c: Ink;
  scene: string;
  track: Readonly<SceneTrack>;
  index: number;
  progress: number;
  elapsed: number;
  pose: ReturnType<typeof scenePose>;
  asset?: SpriteAsset;
  i18n: I18n;
  game?: Game;
}
```

<a id="player-paintSceneTrack"></a>

### `paintSceneTrack`

来自 `project-ultra/player`

绘制一轨，不推进游标、不触发声音。缺失的图集只跳过本层。

```ts
export function paintSceneTrack({ c, track, pose, asset, i18n, elapsed }: Readonly<SceneTrackView>): void;
```

<a id="player-StoryboardHost"></a>

### `StoryboardHost`

来自 `project-ultra/player`

运行时传入游戏实例启用样式层和事件。编辑器可只提供语言和图集，静默定位。

```ts
export interface StoryboardHost {
  i18n: I18n;
  game?: Game;
  lookup?: (source: string) => SpriteAsset | undefined;
  play?: (sound: Cue) => void;
}
```

<a id="player-createStoryboard"></a>

### `createStoryboard`

来自 `project-ultra/player`

创建独立的播放时钟。底色持续到最后一轨，定位、跳过和重复绘制都不会派发提示。

```ts
export function createStoryboard(id: string, board: Storyboard, host: StoryboardHost): Cutscene<CanvasRenderingContext2D>;
```

## [src/player/styles.ts](../src/player/styles.ts)

<a id="player-StyleLayer"></a>

### `StyleLayer`

来自 `project-ultra/player`

以游戏实例隔离的排版规则。高优先级后执行，失败时保留前一层结果。

```ts
export class StyleLayer<S extends object, C extends object> {
  constructor(name: string, validate?: (style: S) => void);
  patch(scope: GameScope, transform: Transform<S, C>, priority?: number): import("../engine/index.ts").Cancel;
  active(bus: GameBus): boolean;
  resolve(bus: GameBus, style: S, context: C): S;
}
```

#### `patch`

注册变换，作用域结束时恢复原规则。传入完整样式对象，返回新对象。

#### `active`

当前游戏中是否存在活动规则。无需变换时保留原对象的身份。

#### `resolve`

从同一初始样式求值，重绘和翻页不会叠加上一帧的偏移。

<a id="player-DepthStyle"></a>

### `DepthStyle`

来自 `project-ultra/player`

大层越大越靠前。同层按 y 升序排列，透明度不改变碰撞与可交互性。

```ts
export interface DepthStyle extends FieldEffects {
  plane: number;
  y: number;
  alpha: number;
}
```

<a id="player-DepthContext"></a>

### `DepthContext`

来自 `project-ultra/player`

排序前的游戏对象。脚底仍使用地图坐标，视觉深度可以独立于脚底。

```ts
export type DepthContext = {
    game: Game;
    time: number;
} & ({
    kind: 'npc';
    npc: NPC;
} | {
    kind: 'walker';
    index: number;
    actor: Actor;
} | {
    kind: 'prop';
    id?: string;
});
```

<a id="player-WalkerContext"></a>

### `WalkerContext`

来自 `project-ultra/player`

只调整演员的表现，不修改队伍、足迹和碰撞。camera 在平面图中为空。

```ts
export interface WalkerContext {
  game: Game;
  time: number;
  index: number;
  camera?: Projection;
}
```

<a id="player-styles"></a>

### `styles`

来自 `project-ultra/player`

按组件、游戏和作用域组合样式。可在逻辑事件中安装，独立撤下。

```ts
export const styles: {
    visuals: StyleLayer<VisualEffects, {
        area: VisualArea;
    }>;
    title: StyleLayer<TitleLayout, TitleContext>;
    viewSwitch: StyleLayer<ViewSwitchStyle, ViewSwitchContext>;
    walker: StyleLayer<Actor, WalkerContext>;
    depth: StyleLayer<DepthStyle, DepthContext>;
    scene: StyleLayer<{
        create?: (id: string, game: Game) => Cutscene<Ink> | undefined;
    }, {
        id: string;
        game: Game;
    }>;
    score: StyleLayer<{
        track: Score;
    }, {
        game: Game;
        battle?: Encounter;
        scene: MusicScene;
    }>;
    bagCard: StyleLayer<InventoryCardStyle, InventoryCardContext>;
    party: StyleLayer<PartyPlacement, PartyFormationContext>;
    formation: StyleLayer<EnemyPlacement, FormationContext>;
    strike: StyleLayer<StrikeStyle, StrikeContext>;
    list: StyleLayer<ListStyle, ListRow>;
    card: StyleLayer<PartyCardStyle, PartyCardContext>;
    aim: StyleLayer<AimStyle, AimContext>;
    target: StyleLayer<TargetStyle, TargetRow>;
    gauge: StyleLayer<TensionStyle, Pick<TensionView, "time" | "battle" | "readout">>;
    bubble: StyleLayer<BubbleStyle, {
        battle: Encounter;
        line: SpeechFrame;
    }>;
    dialogue: StyleLayer<DialogueStyle, {
        game: Game;
        line: Dialogue;
    }>;
};
```

## [src/player/tiles.ts](../src/player/tiles.ts)

<a id="player-drawTiles"></a>

### `drawTiles`

来自 `project-ultra/player`

仅绘制相机可见的格子，保留图层透明度和翻转标记。

- 参数 `ctx`　已按游戏逻辑尺寸设置的上下文。
- 参数 `map`　importTiled 返回的地图。
- 参数 `camera`　相机左上角的世界坐标。
- 参数 `images`　按 firstgid 提供的图集。尚未加载的图集暂时跳过。
- 参数 `foreground`　传 true 时只绘制前景层，可在角色绘制后调用。
- 参数 `board`　房间的 world.tiles。省略时绘制原图。
- 参数 `seconds`　场景逻辑时间，单位为秒。前后景传相同值，省略时停在首帧。

```ts
export function drawTiles(ctx: CanvasRenderingContext2D, map: TileMap, camera: Point, images: Readonly<Record<number, CanvasImageSource>>, foreground?: boolean, seconds?: number, board?: TileBoard): void;
```

## [src/player/title/layout.ts](../src/player/title/layout.ts)

<a id="player-titleSides"></a>

### `titleSides`

来自 `project-ultra/player`

首页菜单支持的水平锚点。子页默认居中。

```ts
export const titleSides: readonly [
    "left",
    "center",
    "right"
];
```

<a id="player-TitleStyle"></a>

### `TitleStyle`

来自 `project-ultra/player`

可由作者提供单页配色、字体和对齐方向。复杂布局可按页面重新排列每个矩形。

```ts
export interface TitleStyle {
  side?: (typeof titleSides)[number];
  accent?: string;
  cursor?: string;
  color?: string;
  font?: string;
  headingSize?: number;
  size?: number;
}
```

<a id="player-TitleContext"></a>

### `TitleContext`

来自 `project-ultra/player`

每次采样的游戏、选项、档位摘要和活动局部时钟。

```ts
export interface TitleContext {
  game: Game;
  mode: TitleActions['mode'];
  panel: PanelView;
  depth: number;
  listening?: boolean;
  time: number;
  page: number;
  pages: number;
  group?: {
      page: number;
      pages: number;
  };
  file?: CheckpointInfo;
  subtitle?: string;
  version?: string;
}
```

#### `listening`

设置页正在等待物理按键。返回按钮用于取消本次采集。

#### `group`

一组存档含多屏扩展命令时，另列该组在所有存档中的位置。

<a id="player-TitleRow"></a>

### `TitleRow`

来自 `project-ultra/player`

可见行的键、绝对下标和点击矩形。调整按钮占用行内空间。

```ts
export interface TitleRow {
  key: string;
  index: number;
  box: Rect;
  minus?: Rect;
  plus?: Rect;
}
```

<a id="player-TitleLayout"></a>

### `TitleLayout`

来自 `project-ultra/player`

所有矩形使用 768 × 432 坐标。字号下限和可用宽度另由文字排版器处理。

```ts
export interface TitleLayout {
  style: TitleStyle;
  title: Rect;
  subtitle: Rect;
  rows: TitleRow[];
  hint: Rect;
  back?: Rect;
  previous?: Rect;
  next?: Rect;
}
```

<a id="player-TitleView"></a>

### `TitleView`

来自 `project-ultra/player`

完整标题页的绘制上下文，包含当前可交互布局。

```ts
export interface TitleView extends TitleContext {
  c: Ink;
  layout: TitleLayout;
}
```

<a id="player-TitleRowView"></a>

### `TitleRowView`

来自 `project-ultra/player`

单行渲染层使用的命令、焦点和命中矩形。

```ts
export interface TitleRowView extends TitleView {
  row: TitleRow;
  entry: PanelEntry;
  active: boolean;
}
```

<a id="player-titleRows"></a>

### `titleRows`

来自 `project-ultra/player`

默认每屏命令行数。文件页可为迁移命令预留最后一行。

```ts
export const titleRows = 4;
```

<a id="player-titleCapacity"></a>

### `titleCapacity`

来自 `project-ultra/player`

带触屏选项的两页使用五行，导航、绘制和点按共用容量。

```ts
export function titleCapacity(panel: PanelView): 4 | 5;
```

<a id="player-titleLayout"></a>

### `titleLayout`

来自 `project-ultra/player`

计算当前可见行及其触摸区域。长插件列表按光标自动分页。

```ts
export function titleLayout(ctx: TitleContext, style?: TitleStyle): TitleLayout;
```

<a id="player-titleHit"></a>

### `titleHit`

来自 `project-ultra/player`

仅命中实际显示的行。空处的点击不会重复提交当前项。

```ts
export function titleHit(layout: TitleLayout, p: Point): "back" | "previous" | "next" | {
    key: string;
    direction: number;
} | undefined;
```

## [src/player/title/pages.ts](../src/player/title/pages.ts)

<a id="player-titlePages"></a>

### `titlePages`

来自 `project-ultra/player`

默认导航页的稳定标识。扩展可按页修改命令或插入独立子页。

```ts
export const titlePages: {
    readonly start: "user:title";
    readonly menu: "user:title/menu";
    readonly load: "user:title/files";
    readonly options: "user:title/options";
    readonly confirm: "user:title/confirm";
    readonly controls: "user:title/controls";
    readonly keyboard: "user:title/keyboard";
    readonly gamepad: "user:title/gamepad";
    readonly defaults: "user:title/defaults";
};
```

## [src/player/title/profile.ts](../src/player/title/profile.ts)

<a id="player-SoundLevels"></a>

### `SoundLevels`

来自 `project-ultra/player`

音量沿用 setMix 的区间 0 至 1。与具体游戏进度独立。

```ts
export interface SoundLevels {
  music: number;
  effects: number;
  voice: number;
}
```

<a id="player-ProfileOptions"></a>

### `ProfileOptions`

来自 `project-ultra/player`

可使用自有档案服务。storage 仅存偏好，传 null 可完全禁用偏好的持久化。

```ts
export interface ProfileOptions {
  slots?: number;
  files?: CheckpointStore;
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null;
  mix?: (levels: Readonly<SoundLevels>) => void;
}
```

<a id="player-StoryProfile"></a>

### `StoryProfile`

来自 `project-ultra/player`

跨重开保留当前档位和设置。各模式共享视觉偏好，只有剧情实例连接存档。

```ts
export class StoryProfile {
  readonly files: CheckpointStore;
  constructor(project: string, options?: ProfileOptions);
  get slot(): number;
  get locale(): string | undefined;
  get controls(): ControlScheme;
  setControls(value: ControlScheme): boolean;
  get remembered(): boolean;
  get levels(): SoundLevels;
  volume(bus: keyof SoundLevels, value: number): void;
  get visuals(): VisualPreferences;
  visual(key: keyof VisualPreferences, value: VisualMode): void;
  select(slot: number): void;
  connect(extensions: Extensions): () => void;
}
```

#### `slot`

0 对应原单档。

#### `locale`

可选语言偏好。由宿主与当前可发布语言求交集。

#### `controls`

按作品保存的键位副本，旧版记录缺少此字段时采用默认设置。

#### `setControls`

只写偏好，不改存档。无法持久化时仍保留本次会话的键位，并返回 false。

#### `remembered`

最近一次有持久化记录或写入成功。和进度是否保存无关。

#### `levels`

当前三路音量的独立副本。

#### `volume`

改变三路音量中的一路。拒绝未知总线和非有限数。

#### `visuals`

取得当前动效和闪烁设置的副本。

#### `visual`

调整视觉表现。按作品保存，不随剧情读档回退。

#### `select`

读档确认后选择本次档位，不读写游戏进度。

#### `connect`

绑定到现有及将来的剧情实例。成功写入后采用插件实际写入的槽位。返回解除绑定的函数。

## [src/player/title/screen.ts](../src/player/title/screen.ts)

<a id="player-TitleOptions"></a>

### `TitleOptions`

来自 `project-ultra/player`

作者可单独替换画面、排版、声音或用 game.panels 注入自定义流程。

```ts
export interface TitleOptions extends Partial<Pick<TitleActions, 'mode' | 'profile' | 'languages' | 'language' | 'credits' | 'transfer'>> {
  subtitle?: Text;
  version?: string;
  style?: TitleStyle;
  still?: boolean;
  art?: (v: TitleView) => void;
  sound?: false | ((cue: Cue) => void);
  end?: (event: ActivityEnd) => void;
}
```

#### `still`

固定动画首帧，不影响键盘和指针导航。

#### `art`

只替换底图。页面和各行由 layers.title 与 layers.titleRow 控制。

<a id="player-titlePanel"></a>

### `titlePanel`

来自 `project-ultra/player`

供宿主辅助文字和调试器查询，只能查看已有的菜单。

```ts
export function titlePanel(activity?: Activity): import("../../engine/panel-stack.ts").PanelView | undefined;
```

<a id="player-titlePreview"></a>

### `titlePreview`

来自 `project-ultra/player`

在独立的预览实例上排版开场，不创建播放器、监听键盘或启动游戏循环。

仍会派发该实例的 panel 事件。关闭预览时调用 dispose，宿主拥有 game。

```ts
export function titlePreview(game: Game, options?: TitleOptions): {
    draw(c: Ink, time?: number): void;
    dispose: () => void;
};
```

<a id="player-titleScreen"></a>

### `titleScreen`

来自 `project-ultra/player`

打开一个全屏剧情活动，返回值可由作者提前取消。空白点击不确认，已消失的键不会替换成相邻操作。

- 参数 `player`　使用剧情模式的播放器。普通开局在 player.start 前调用。
- 参数 `options`　可用 start 开始新作品，menu 返回当前旅程，load 从游玩中直接进入读档。

```ts
export function titleScreen(player: Player, options?: TitleOptions): Activity;
```

## [src/player/title/sky.ts](../src/player/title/sky.ts)

<a id="player-titleSky"></a>

### `titleSky`

来自 `project-ultra/player`

两倍像素绘制的远塔、月轮与倒影。右栏布局将风景整体镜像。

```ts
export function titleSky(v: TitleView): void;
```

## [src/player/title/view.ts](../src/player/title/view.ts)

<a id="player-paintTitle"></a>

### `paintTitle`

来自 `project-ultra/player`

全屏、底图和每一行独立经过可替换的绘图层，文字严格按矩形度量。

```ts
export function paintTitle(v: TitleView, art?: (view: TitleView) => void): void;
```

## [src/player/typography.ts](../src/player/typography.ts)

<a id="player-fallbackFonts"></a>

### `fallbackFonts`

来自 `project-ultra/player`

可在自定义字体还没有字形时继续使用默认内嵌字库。

```ts
export const fallbackFonts = "\"UltraPixel\",\"Courier New\",\"Noto Sans CJK SC\",\"Microsoft YaHei\",monospace";
```

<a id="player-Typeface"></a>

### `Typeface`

来自 `project-ultra/player`

Canvas 字体栈与字号。font 为 CSS font-family 部分，size 为逻辑像素。

```ts
export interface Typeface {
  font?: string;
  size?: number;
  lineHeight?: number;
}
```

<a id="player-fitLabel"></a>

### `fitLabel`

来自 `project-ultra/player`

在指定宽度内优先使用完整的整数像素字号，达到下限后按字素加省略号。不会按水平方向拉伸。

```ts
export function fitLabel(c: Ink, value: string, width: number, size: number, min?: number, font?: string): {
    value: string;
    size: number;
    width: number;
};
```

<a id="player-label"></a>

### `label`

来自 `project-ultra/player`

使用与排版相同的字体栈和省略规则绘制一行。返回最终尺寸，供光标、装饰和命中区域使用。

```ts
export function label(c: Ink, value: string, x: number, y: number, width: number, size: number, color: Ink['fillStyle'], font?: string, align?: CanvasTextAlign): {
    value: string;
    size: number;
    width: number;
};
```

## [src/player/visuals.ts](../src/player/visuals.ts)

<a id="player-visualModes"></a>

### `visualModes`

来自 `project-ultra/player`

system 跟随系统的减少动态效果选项。两项偏好可独立改为 reduced 或 full。

```ts
export const visualModes: readonly [
    "system",
    "reduced",
    "full"
];
```

<a id="player-VisualMode"></a>

### `VisualMode`

来自 `project-ultra/player`

单项偏好的持久化取值，旧存档和缺省值都采用 system。

```ts
export type VisualMode = (typeof visualModes)[number];
```

<a id="player-VisualPreferences"></a>

### `VisualPreferences`

来自 `project-ultra/player`

玩家分开选择镜头与角色的表现幅度，以及闪光强度。

```ts
export interface VisualPreferences {
  motion: VisualMode;
  flashes: VisualMode;
}
```

<a id="player-VisualEffects"></a>

### `VisualEffects`

来自 `project-ultra/player`

可由项目或插件进一步减少局部效果。最终强度以玩家选择为上限。

```ts
export interface VisualEffects {
  readonly reduceMotion: boolean;
  readonly reduceFlashes: boolean;
}
```

<a id="player-VisualArea"></a>

### `VisualArea`

来自 `project-ultra/player`

正在查询偏好的绘制区域，供视觉样式扩展按上下文降级。

```ts
export type VisualArea = 'title' | 'text' | 'battle' | 'arena' | 'world' | 'interface';
```

<a id="player-useVisuals"></a>

### `useVisuals`

来自 `project-ultra/player`

让本作用域使用宿主维护的偏好对象，绘制时读取最新值。多个绑定后者优先。

- **返回值**　归还此次设置的函数，作用域结束时自动执行。

```ts
export function useVisuals(scope: GameScope, value: Readonly<VisualPreferences>): () => void;
```

<a id="player-visualEffects"></a>

### `visualEffects`

来自 `project-ultra/player`

在一组绘制前读取一次动效选项。无实例时采用系统设置。

- 参数 `area`　组件名称。作者可按区域补充约束，无需改动模拟逻辑。

```ts
export function visualEffects(bus: GameBus | undefined, area: VisualArea): VisualEffects;
```

## [src/player/wardrobe.ts](../src/player/wardrobe.ts)

<a id="player-CostumeView"></a>

### `CostumeView`

来自 `project-ultra/player`

原始对象和画布上下文。npc 和 walker 使用地图坐标，其他场合与 layers.sprite 相同。

```ts
export type CostumeView = SpriteView | (WorldView & {
    place: 'walker';
    actor: Actor;
    index: number;
}) | (WorldView & {
    place: 'npc';
    npc: NPC;
});
```

<a id="player-CostumeOptions"></a>

### `CostumeOptions`

来自 `project-ultra/player`

运行时可改目标、动作优先顺序、局部时钟、锚点和位置。返回 false 将本次处理交还给下一层。

```ts
export interface CostumeOptions {
  priority?: number;
  preload?: boolean;
  plan?: (costume: Costume, view: Readonly<CostumeView>) => void | false;
}
```

<a id="player-artStyle"></a>

### `artStyle`

来自 `project-ultra/player`

把作者使用的整数百分比和自动缩放标记转成采样参数。

```ts
export function artStyle(pick: Pick<Costume, 'anchor' | 'fit'>, binding: Readonly<ArtBinding>): {
    anchor: import("../engine/arena.ts").Point;
    fit: {
        w: number;
        h: number;
    };
    rate: number;
    walkCycle: number | undefined;
    runCycle: number | undefined;
    scale: number | undefined;
    aliases: Record<string, string> | undefined;
    flipX: boolean | undefined;
};
```

<a id="player-npcCostume"></a>

### `npcCostume`

来自 `project-ultra/player`

按地图演员当前朝向、行走状态和说话对象解析可调整的造型请求。不绘图，不派发标记。

```ts
export function npcCostume(game: Game, npc: NPC, time?: number): Costume;
```

<a id="player-ArtMatch"></a>

### `ArtMatch`

来自 `project-ultra/player`

图集查询结果。可修改定位和别名副本，保持像素与帧定义只读。

```ts
export interface ArtMatch {
  key: string;
  source: ArtSource;
  binding: ArtBinding;
}
```

<a id="player-lookupArt"></a>

### `lookupArt`

来自 `project-ultra/player`

按绘制顺序查找已安装的静态绑定。先选高优先级画册，再按给定的候选位置查找。

不运行 plan 和绘制回调。查找仅限该游戏实例的活动作用域，卸载后自动露出下层画册。

```ts
export function lookupArt(events: GameBus, slots: string | readonly string[]): ArtMatch | undefined;
```

<a id="player-costumeBounds"></a>

### `costumeBounds`

来自 `project-ultra/player`

读取图册绑定在指定场合的占区，含图集偏移和镜像，坐标相对锚点。没有图册时返回空。

仅测量静态绑定，不调用 plan 或绘图回调。卸载时缓存随图册释放。

```ts
export function costumeBounds(events: GameBus, slot: string, place: Parameters<typeof costumeFrame>[0]): Rect | undefined;
```

<a id="player-applyArt"></a>

### `applyArt`

来自 `project-ultra/player`

为该作用域安装可卸载的原画。缺少绑定时保留原主题，旧项目不需要额外图集。

安装前校验所有图像与引用。图集按身份共享，动作取自当前对象，不在绘制时推进脚本或发送事件。

```ts
export function applyArt(scope: GameScope, input: ArtBook, options?: CostumeOptions): import("../engine/index.ts").Cancel;
```
