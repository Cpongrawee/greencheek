# Design decisions

Greencheek should feel like a bond with a real bird, and it should help with focused work. Most decisions below follow from those two goals.

## The bird

- **Nothing covers the bird, and there are no status bars.** You read it: an empty cup it taps, fluffed feathers, a tail spread before a bite. Button fill shows the rest. The one exception is a health number in the top bar.
- **Each behaviour is explained once.** After that, you have to read the bird.
- **Some things are never told.** Its personality, favourite perch and preferred foot can only be noticed.
- **It always warns before it bites.** A moody adult may guard its cup, but that never blocks feeding, coins or health.
- **The colour is a surprise.** Feathers grow in the order of a real chick, and the colour name appears only when the coat is complete. The game therefore never shows a preview of a grown bird, and the demo is a separate page.
- **Bright and happy beats realistic.** Looks were chosen by comparing pictures side by side. Darker, more realistic greenhouses felt sad and were rejected.

## Work and money

- **One rule for every session length:** each full 30 minutes earns 10 coins and one trip, also when you stop early. Long and short sessions are equally fair.
- **Three sessions pay for one day of food.** Free food was considered and rejected, because then care is not a commitment.
- **Coins never buy trust, health points or feather colour.**
- **The bird can die.** Why: [ADR 0001](adr/0001-the-bird-can-die.md).

## Time

The state is a save plus the current time. Opening the game moves the whole home forward, so a closed page costs nothing.

- **Chance comes from seeds, not from reopening.** Weather, trips and illness give the same result however often the page is reloaded.
- **A wrong clock is not the bird's fault.** When time jumps forward by more than 6 hours, the state before the jump is kept. If the clock later returns to a time inside that jump, the jump was false and the old state comes back. The accepted cost: setting the clock back on purpose also revives a bird.

## Saves

An old tab used to be able to overwrite newer care. Now each save stores the numbers of the last 20 saves it grew from. A stored save that is not in that line came from somewhere else, so it is loaded instead of overwritten, and finished work sessions are carried over once.

On this site, saves stay in your browser. The code also supports an account database when it runs as a claude.ai artifact.

## Drawing

- Feathers are instanced, and the vertex shader bends, parts and wets them.
- Tail feathers are stored twice, in opposite order, so their soft edges blend correctly from above and below.
- The greenhouse is rendered in Blender as six faces at four times of day, then projected onto simple walls, so the camera still shows depth.
- The big branch fades into the backdrop with `alphaToCoverage`. Normal transparency made every frame 15% slower, even with the branch off screen.
- The bird never freezes to save power. A still bird does not feel alive, so the frame rate drops instead.

## Languages

Each text sits next to its translation: `tr('ไทย', 'English')`. There are no keys to look up, and a missing translation is easy to see. The cost is that changing the language reloads the page.

## Testing

- The rule files never draw, so Node can simulate weeks of care in seconds.
- Browser tests open the real game with a prepared save and a fast clock. They check what the player sees: text contrast by day and night, whether the food really meets the beak, and whether the chick's head stays on screen.
- Passing tests do not prove that a bird looks right, so the tests also save pictures for a person to check.
