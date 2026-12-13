# Supermarkt Tycoon

A supermarket management game in a single self-contained HTML file: `index.html`.
Opening it in a modern browser is all it takes, on a computer or a phone. No server, installation or internet connection needed.
The game is available in Dutch and English (switch under Options). Nederlandse readme: [README.nl.md](README.nl.md).

**Current version: 3.9.0**

## About this project

This game was vibe-coded: designed, play-tested and directed by Rolf Kunst, with all code, graphics and translations written by Claude (Anthropic) in conversation. The code has been tested by playing and by automated tests, but not reviewed line by line by a human.

## How to play

1. The shop is closed. Look over your shelves, order stock and click **Start day**.
2. Customers arrive from 08:00 with a shopping list, pick up products and pay.
3. Click a shelf to restock it or swap its product. Click a spill to clean it up.
4. At the end of the day you pay wages, rent and energy and see the daily summary.
5. Revenue and happy customers earn XP. Higher levels unlock new products, fixtures, upgrades and shop space.
6. Some of your customers come by car and need a parking space. Expand the car park under **Shop**.
7. The season changes every week. You can tell by the grass and the trees, and customers then ask for different products: ice cream and soft drinks in summer, tea and smoked sausage in winter. **News** shows what is selling well right now.

## Controls

| Action | Input |
| --- | --- |
| Inspect an object, customer or employee, clean up a spill | click |
| Move the view | drag |
| Zoom | mouse wheel |
| Pause | space |
| Speed | 1, 2, 3 |
| Rotate while building | R |
| Stop building, deselect | Esc or right mouse button |
| Sell the selected object | Delete |
| Restock the shelf under the mouse | V |
| Open menus | B build, O order, P prices, T staff, F finance, W shop, M missions |
| Phone | drag = move, pinch = zoom, tap = click |

## Saving

- Automatic: every minute and at the start and end of each day (LocalStorage).
- A backup of the previous day is kept. If the save is damaged, the backup is loaded.
- Under Options you can export your progress to a `.json` file and import it again.
- Storage keys: `supermarktTycoon.save`, `supermarktTycoon.save.backup`.

## Building from source

`index.html` is generated; do not edit it by hand. The source lives in `src/` (data, game logic, rendering, sprites, user interface) and is written in Dutch. The English version is produced at build time: every text a player can see is looked up in `i18n/en.json` and replaced.

```
npm install          # once: installs acorn, the JavaScript parser used by the translation step
python3 build.py index.html
```

- The build needs Python 3 and Node.js.
- After changing or adding texts, run the build and open `i18n/missing.json`: it lists the texts that have no English translation yet. Add them to `i18n/en.json` (Dutch text → English text; `{0}`, `{1}` stand for values filled in by the game) and build again.
- Short lowercase words that are also used as internal codes are translated through `i18n/words.json`.

## Changelog

### 3.9.0 (2026-12-13) – Cars and car park

- **Customers also come by car.** They drive up along the street, turn into a parking space, get out, take a basket, do their shopping, walk back to the car and drive off.
- **Car park** between the pavement and the street, in front of the shop. You start with 3 spaces.
- **Expanding** is done under **Shop**, in seven steps: 5, 8, 12, 17, 23, 30 and 38 spaces (€ 300 to € 20,000). Each step unlocks at a larger shop format.
- The larger your shop, the more customers come by car: from 12% at the market stall to 54% at the hypermarket. Customers who come by car buy about a third more.
- **Full is full**: when there is no space, half of them park further away and walk; the other half drive on (you see 🅿️ Full!). The day summary reports how many cars drove on.
- **Parking fee** (from Large supermarket): free, € 0.50, € 1, € 1.50 or € 2 per car. Every euro costs about 10% of the car customers, so it pays off mainly when your car park is often full. The income is shown in the day summary.
- A saved game from an earlier version gets a car park that matches its format.
- **Weather**: every season now has at least one rainy day (in winter: a snowy day). A second wet day in the same season happens now and then. A heatwave never coincides with rain.
- The street now lies below the car park; the view has been adjusted for that.

### 3.8.0 (2026-12-11) – Seasons

- **Seasons are now visible.** Each season lasts a week (spring, summer, autumn, winter; it starts again after 28 days).
  - Spring: fresh grass with daisies, trees in blossom.
  - Summer: full green foliage.
  - Autumn: orange, red and yellow trees, leaves on the grass and the pavement, falling leaves.
  - Winter: snow on the grass, the shrubs and the pavement; bare trees with snow on the branches. Fir trees stay green.
- **Trees around the shop**: broadleaf trees, birches and firs beside and behind the shop and across the street. They move along when the shop grows.
- **Regular products sell differently per season.** Examples: ice cream +80% in summer and −50% in winter, spring water +50% and beer +45% in summer, tea +50% and smoked sausage +60% in winter, eggs +50% in spring, apples +35% in autumn. Customers do not buy more in total: the mix of products shifts.
- A small label behind the product name in **Prices** (Range & prices) and **Order** shows when a product sells better or worse this season (for example ☀️ +45%).
- **News** shows what is in more and less demand this season, and announces the next season two days ahead. The day summary mentions the change as well.
- The **order advice** takes a season that starts tomorrow into account.
- **Weather per season**: a heatwave mostly comes in summer, rain mostly in autumn. In winter **snow** falls instead of rain (Snowy day): fewer visitors and a dirty floor, just like rain. (Since 3.9.0 every season has at least one wet day.)
- **Seasonal decoration**: now also helps regular products that do well in the season (+15%); true seasonal products stay at +30%.

### 3.7.1 (2026-12-11)

- Readme: a note on how the game was made, and an English readme.

### 3.7.0 (2026-12-11) – Dutch and English

- **Bilingual.** The game is available in Dutch and English. Under Options there is a button to switch (🌐 English / 🌐 Nederlands); the game saves, reloads and continues where you were.
- **The default language follows the browser:** a Dutch browser starts in Dutch, any other in English. Your choice under Options is remembered. Add `?lang=en` or `?lang=nl` to the address to force a language.
- **Everything is translated:** menus, products, fixtures, upgrades, missions, events, notifications, the daily summary and the lettering on the shop front. In English, amounts are shown as € 1,234.50.
- Proper names stay as they are: the title Supermarkt Tycoon, the names of staff and the supplier Van Dijk. Messages already in the log stay in the language they were written in.
- It is still a single file, though a larger one (about 690 KB), because it contains both languages.

### 3.6.1 (2026-12-11)

- **Returning the basket.** After paying, customers walk out with their bag and the empty basket (or trolley), put it back at the entrance and only then walk away.

### 3.6.0 (2026-12-11)

- **Baskets at the entrance.** Outside, to the left of the entrance, stand the shopping baskets: red hand baskets, blue trolley baskets after the upgrade and finally a bay of shopping trolleys. Customers walk past it first to take one and only then go inside; until that moment they walk empty-handed.

### 3.5.2 (2026-12-10)

- Phone: the view no longer moves when you tap something. The sheet simply slides over it, and after closing the playing field is exactly where it was.

### 3.5.1 (2026-12-10)

- **Status bar on the phone in two rows** (portrait): cash, level, reputation, satisfaction, customers and events on top; below them the day, the clock and Start day or the speed buttons. Everything now fits without swiping.
- **Flickering on the phone addressed.** All sprites now sit together on a few large sheets instead of each on its own image. A phone therefore only has to handle a handful of images per frame instead of hundreds. If it still flickers, switch the sprites off under Options and let me know.

### 3.5.0 (2026-12-10) – mobile

- **Phone layout.** On a narrow or low screen the game switches automatically: a slim status bar at the top (42 px), the buttons in one row at the bottom (52 px, swipe sideways) and nothing but playing field in between. In landscape the buttons are on the left and the panel on the right.
- **Panels as a sheet.** A panel slides up over half of the screen; use ⇕ to make it large or small.
- **Touch controls.** Dragging with one finger moves the view, pinching with two fingers zooms, tapping is clicking.
- **Building on a phone.** The sheet disappears and you get a build bar: tap where the fixture should go, then tap *Place* (or tap the same spot again). *Rotate* rotates, *Done* stops.
- **Status bar.** Cash and level come first; the rest (reputation, satisfaction, customers, events, day) is found by swiping the bar sideways. Before the day starts it shows Start day, after that the speed buttons.
- Nothing has changed on a computer.

### 3.4.1 (2026-12-10)

- **More keyboard shortcuts:** V restocks the shelf under your mouse (or the selected shelf). O order, P prices, T staff, F finance, W shop, M missions. The full list is under Options.

### 3.4.0 (2026-12-10)

- **Customers shop smarter.** They no longer work through their list in order but always take the product that is nearest. Chilled goods come after that and frozen food last. Whatever is sold out at that moment they leave until the end, so it may have been restocked in the meantime. A logical layout (things often bought together placed together, chiller and freezer towards the checkout) now gives shorter walking routes.
- **Levels go more slowly.** A new level now arrives shortly before the money for the next step, instead of days earlier. In the test runs: level 3 around day 9–10 (was day 4), level 5 around day 18–19 (was day 13), level 7 around day 36 (was day 25). Your current level stays; only the next one takes longer.

### 3.3.0 (2026-11-30)

- **Expanding the stockroom.** The storage rack, cold room and freezer room can be expanded twice, just like the shelves. Click one and choose *Expand*: rack 160 → 256 → 384 items, cold room 200 → 320 → 480, freezer room 160 → 256 → 384. The first step is available from level 3, the second from level 6, for 60% and then 120% of the purchase price. It takes no extra floor space and every step adds a gold star.

### 3.2.1 (2026-11-30)

- Cancelling now also gives back today's order capacity for an order you placed in an older version.

### 3.2.0 (2026-11-30)

- **Cancelling an order.** Under Order, every order that is still on its way has a *Cancel* button. You get the purchase value back minus a 15% cancellation fee (at least € 10); the delivery fee is lost. If you ordered today, today's order capacity is freed up again as well.
- **More generous delivery times from the regular suppliers.** Ordered before 08:00 arrives at 09:00, even if you have already started the day (previously that only worked before starting). Ordered between 08:00 and 11:00 arrives three hours later. After that it becomes tomorrow at 07:00. Express remains 45 minutes.
- The order suggestion uses the day on which the delivery actually arrives.

### 3.1.1 (2026-11-29)

- Build menu: Giant product and Seasonal decoration now show their picture straight away (it only appeared after a click).

### 3.1.0 (2026-11-29) – decoration and lighting

- **Giant product** (Build → decoration, level 3, € 350): a giant banana, cheese or bottle on a podium. Click it and pick the product; it sells 35% better. Ambience +2.
- **Spotlight above a shelf** (click a shelf, level 4, € 180): the product on that shelf sells 20% better and ambience rises by 1.
- **Seasonal decoration** (level 3, € 260): changes by itself: Easter branches in spring, a beach parasol in summer, pumpkins in autumn and a Christmas tree in winter. Seasonal products sell 30% better. Ambience +3.
- **Neon sign** (upgrade, level 4, € 1,800): neon tubes around the name sign. 8% more visitors, 20% after 17:00.
- **Doormat** (upgrade, level 2, € 150): far less mud comes in on rainy days.
- **Background music** (upgrade, level 3, € 900): customers are more patient in the queue. You hear a soft tune while the shop is open; under Options you can switch it off without losing the effect.

### 3.0.0 (2026-11-29) – one product per shelf

- **Every shelf holds one product.** There are six shelves, each one tile in size: Dry goods shelf, Drinks shelf (new, blue), Bread shelf, Fruit & veg crate, Chiller and Chest freezer. Drinks now belong on the drinks shelf. The medium and large shelves and the produce stand are gone.
- **Expanding shelves.** Click a shelf and choose *Expand*: from 30 to 48 items (from level 4) and then to 72 items (from level 8). The chiller and chest freezer go from 28 to 45 and 67, the bread shelf from 24 to 38 and 58. It costs 60% and then 120% of the purchase price. Expanded shelves get a gold star per step and look visibly fuller.
- **Baskets, large baskets, trolleys.** Customers start with a red hand basket (at most 4 different products). With the *Large shopping baskets* upgrade (level 3, € 500) they take up to 8, with *Shopping trolleys* (level 6, € 2,200) up to 16. You can see the difference in the shop.
- **Old saves are converted.** A shelf with several products is replaced in the same spot by separate shelves, with the stock inside. If a shelf held more products than it had tiles (large shelf, large chiller, freezer), the stock of the product that no longer fits goes back to the stockroom and you need to buy one more shelf. Anyone already at level 3 or 6 gets the baskets and trolleys for free.

### 2.4.0 (2026-11-29)

- **Rainy days make the floor dirty.** On a rainy day (about once every two weeks, and you see it a day ahead in the forecast) customers come in with wet, muddy shoes. Wet footprints appear at the entrance and more gets spilled further into the shop as well. In the test days that gave 11 to 18 spills in a day, against 2 to 6 on a dry day. A cleaner, or clicking yourself, keeps up with it.
- **Rain on screen:** rain falls outside, the pavement splashes and customers walk to the entrance with an umbrella.
- **Bubble sound when cleaning**, both when you click a spill away yourself and when the cleaner does it.

### 2.3.0 (2026-11-29)

- **Two new products:** Tea (drinks) and Butter (dairy). Both departments now have six products, so they fit neatly on equal shelves. There are 51 products in total; the Hypermarket may stock all 51.
- **Customers no longer ask for something else when your range is full.** If you stock as many products as your format allows, nobody comes for a product you do not have. If you stock fewer, a customer now and then looks for something you could order (never something that is still locked).

### 2.2.2 (2026-11-29)

- Chart under Finance: the amounts now have their own column on the left, so the bars of the first day no longer run through them.

### 2.2.1 (2026-11-28)

- The large product picture in the middle of each shelf slot is gone; you now only see the stock itself. If a slot is empty, a faint picture of the product is shown, so you can still see what belongs there.

### 2.2.0 (2026-11-28) – everything as sprites

- **Dedicated product pictures.** All 49 products have their own drawing: the banana is a banana, the carrot a carrot, and likewise cheese, croissant, toilet paper, pizza, tulips and the rest. They appear on the shelves, in customers' speech bubbles and in the menus (ordering, prices, stocking a shelf, customer and staff panels, daily summary).
- **Checkouts, self-checkout, storage rack, cold room, freezer room, plant, bin, promotion board and mood lamp** are now sprites as well.
- The **Sprites on/off** button under Options switches everything at once, including the pictures in the menus.
- Still emoji: the buttons on the left, the categories, notifications and missions. The floor, walls and shop front are still drawn with code.

### 2.1.0 (2026-11-28) – sprite trial

- **Customers and staff as sprites.** Every figure is now an SVG drawing instead of separately drawn shapes: three viewing directions (front, back, side), a walking animation, six hairstyles, a face, and for staff a cap and apron. Thieves keep their hood and sunglasses.
- **Shelves as sprites.** Gondola shelf with price rail, wooden crate and stand, bread rack with wicker baskets, chiller and freezer. The stock consists of product pictures per type (fruit, bread, bottle, carton, bag, tray, box) in the colour of the product.
- **On/off button** under Options ("Sprites on/off"), so you can compare old and new. The choice is saved with your game.
- Not yet converted: checkouts, storage racks, decoration, the shop itself and the emoji on the shelves and in the menus.
- The game remains a single HTML file; the sprites are inside it.

### 2.0.0 (2026-11-28)

A big round based on a few hours of play.

- **Starting small, 9 formats.** You start as a market stall with five products and grow in eight steps: Market stall → Kiosk → Corner shop → Mini-market → Supermarket → Large supermarket → City supermarket → Megastore → Hypermarket. Each format has its own look, rent, footfall and staff ceiling. The overview is under **Shop**.
- **Maximum number of products per format:** 5, 8, 12, 17, 23, 30, 37, 44 and 49 (everything). The counter is under **Prices**. Swapping a product is always allowed.
- **Shelves in three sizes:** small (1 slot), medium (2 slots) and large (4 slots). Chillers also in small, medium and large.
- **A crate per vegetable:** a separate one-tile crate with one kind of fruit or vegetable. The large produce stand (2×2, four kinds) remains available from level 3.
- **Getting rich less quickly.** Formats, fixtures, upgrades and wages cost more, the bank lends less and expanding really takes saving up. In the test runs a good player reaches the Supermarket around day 35 and the City supermarket around day 70; the full range is only possible in the Hypermarket.
- **Missions:** 41 of them, with higher targets and smaller rewards. All missions always count, even when they are not yet on screen.
- **Shoplifters are recognisable:** a dark hoodie with the hood up and sunglasses. As soon as someone walks past the checkout with a full basket you get a notification and a ❗ above his head (🚨 with cameras). Thieves walk away a little more slowly, so you have time to click. Now and then an ordinary customer wears a hood too, so look for the sunglasses.
- **Crowds build more gradually.** The stream of customers rises and falls smoothly instead of in peaks, and people who see a long queue walk on ("passers-by" in the daily summary) instead of standing angrily in the shop. Customers are more patient in the queue and the checkouts work faster.
- **85% satisfaction is achievable.** Customers choose their shopping from what you stock; only now and then does someone look for something you do not have, more often if you stock less than your format allows. Ambience (plants, lamps, renovation), full shelves and a clean floor lift you above 85%.
- **You work in the shop yourself.** The owner (gold cap) runs the checkout and restocks for free until you hire staff.
- **Old saves keep working.** A game from version 1 is loaded as a Supermarket (format 5 of 9) with the layout as you had it. If you want to see the market stall, start a new game via Options.

### 1.1.0 (2026-11-26)

- **Clicking customers:** a click on a customer opens a panel that stays open while the customer walks on. You see what he is doing, his shopping list with the outcome per product (picked, sold out, too expensive, not in the range), his basket, budget, patience, waiting time and complaints. The chosen customer gets a yellow ring and an arrow.
- **Clicking employees:** a panel with what the employee is doing now, energy, experience, what he is carrying and what he has done today. From there you can change the role, give a raise, train, send on a break or dismiss.
- **Stockroom contents:** click a storage rack, cold room or freezer room and you see how much of each product is stored (all racks together; stock is not tracked per unit), the shelf life of the oldest batch and what is on its way.
- **Catching shoplifters:** a thief loads more than his budget and walks past the checkouts to the exit with a full basket. Click him and choose *Confront about theft*: the goods go back and you collect a € 50 fine. Nervous customers occasionally show 👀, but that is no proof: accusing an honest customer costs reputation.
- **New role Security guard** (from level 3): keeps watch at the exit and runs after fleeing thieves.
- **Security cameras adjusted:** 60% fewer thieves (was 80%) and fleeing thieves are marked in red with a notification.
- Thieves appear from day 2 and slightly more often than before (2.5% of customers, was 2%); every thief who escapes is now reported. The daily summary shows how many thieves were caught and how many escaped.
- New mission: catch 5 shoplifters.
- Figures are easier to click (wider margin, the nearest one wins).

### 1.0.2 (2026-11-26)

- A dedicated favicon: a white shopping trolley with groceries on an orange-red square. The icon is inside the HTML file itself, so no separate file is needed.

### 1.0.1 (2026-11-25)

- A more compact top bar, so the Start day button stays in view in a narrow window too (from 980 px). XP is now shown as a percentage in the bar; the exact figure is in the tooltip.

### 1.0.0 (2026-11-25)

- First version.
- Building a shop on a grid: shelves, produce stand, bread rack, chillers, freezer, checkouts, self-checkouts, storage racks, cold and freezer room, decoration and lighting. Moving, rotating and selling.
- 49 products in 10 categories with purchase price, selling price, shelf life, popularity and margin.
- Ordering from 4 suppliers with delivery time, order capacity and order suggestions.
- Customers with a shopping list, budget, preference, patience and queue tolerance who visibly walk through the shop.
- Staffed checkouts and self-checkouts with queues.
- Staff: cashiers, shelf stockers, stockroom workers, cleaners and managers with wage, speed, experience, energy and happiness.
- Finance: revenue, costs, result, cash flow, chart, loans and bankruptcy.
- A day cycle with opening hours, weekdays, seasons, pause and three speeds.
- 15 upgrades, 4 shop expansions, 4 marketing campaigns, 13 kinds of events and 27 missions.
- Saving, loading, backup, export, import and reset.
