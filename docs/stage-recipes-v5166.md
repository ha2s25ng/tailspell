# Stage recipe milestone rewards · v5.16.6

The first clear milestones at stages 10, 20 and 30 each unlock one random unknown awakening recipe. Claims are explicit via a reward button in the main menu, stage map or results. Existing stagesCleared records qualify retroactively; normalization does not grant rewards automatically or alter prior purchases.

A pure campaign-accounting function excludes the union of recipeDiscoveries and awakeningDiscoveries, removes each selected recipe from the remaining pool, awards one capsule ticket when no unknown recipe remains, and persists stageRecipeRewardsClaimed independently from chapter rewards. This prevents repeated claims after reload and on later clears. Gold, equipment, costume ownership and legacy chapter reward accounting are unchanged.

The engine reads current saved data under a Web Lock when available, guards duplicate clicks, persists discoveries/tickets and claim marks in one storage write, and only then displays the granted recipe ingredients. Failed storage restores the previous in-memory save and leaves the claim available. Known recipes automatically appear in the existing codex and weapon-card hint system; capsule rates are unchanged.

Validation covers legacy saves at stages 0/9/10/19/20/30, exclusion of both discovery sources, unique bulk grants, partial/all-complete collection ticket fallback, reload and later milestones, actual claim UI content, simultaneous clicks and storage failure/retry.
