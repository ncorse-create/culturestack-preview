# Buddy Circles · Three takes on Night Shift

[Compare all three](index.html) in the same four-person conversation. Mira shares *Chungking Express*, Theo follows with *Disco Elysium* and June picks *In Rainbows* for the walk home. Change looks on the comparison page to keep your messages, reactions, queue and draft.

**Try the transition first.** Select **Circle** and tap **Chat** under the album. The entire Circle page slides away. Back returns to your Circle, and **Replay** runs both steps automatically. The default link opens directly in chat.

## The looks

### [A · Cadence](look-a.html)

Tailed bubbles and small cover cards keep a fast conversation easy to scan. Tapbacks sit on the edge of a bubble, including a tiny vinyl record for **On repeat**.

The warm outgoing fill uses the Liner Notes accent. The compact covers follow `AlbumArtwork`, `AspectArtwork` and `lxCoverFinish`. The queue button and reactions borrow from `FeedPostRow` and `FeedReaction.gem`.

### [B · Afterglow](look-b.html)

The most recently shared cover lights the room. Each card keeps its own artwork and lighting. Share a pale album like *OK Computer* after *In Rainbows* to see the background change.

The backdrop borrows from `NowPlayingView` and `NowPlayingBackdrop` in `Services/AppleMusic/MusicPlayerViews.swift`. The cards use the review treatment from `LXArtworkBackdrop` and `FeedPostRow`. Two static blurs crossfade, keeping the foreground text and controls sharp. The active Circle’s cover doubles as a shortcut beside the composer.

### [C · Margins](look-c.html)

A Spectral masthead, numbered picks and tilted sleeves turn the chat into a set of liner notes. The right-hand column holds the artwork. A thin rule marks your replies.

The five-color registration marks follow `LXCategoryAccent.brandStrips` in the order of `LXShelfMark`. The index numbers and timestamps use the mono role from `LXTypeface`. The sleeves echo `CirclesView.swift`’s `pulseArtwork` treatment, with `AspectArtwork` proportions and a shelf-colored edge.

## Try the conversation

- **React** by holding a message or right-clicking it. A double-tap toggles a heart. Pick your reaction again to remove it. With a keyboard, focus a bubble and press Enter or Space.
- **Reply** by swiping a message horizontally or choosing Reply in the menu. Type and send. Tap either quote to find its source.
- **Share** using the library button to the left of the input. Search or filter, choose a cover and tap Send. Tap an existing card for details, or its plus button to queue it.
- **Explore** by tapping the chat title for all shared items, the read receipt for readers, or the ellipsis for the spoiler thread, appearance and Replay. The spoiler thread requires an explicit reveal and has its own draft.
- **Compare** using the look and theme controls. On a narrow screen, open the sliders button for the scene list. On a frame-free page, use the ellipsis to show preview controls again.

## Screenshot links

Open the HTML files directly or serve the folder as static files. Use a 393 × 852 CSS-pixel viewport at 2× or 3×. Wait for page load and `document.fonts.ready`. Links select the requested view immediately. Only the typing dots and subtle edit animations loop.

| Parameter | Values |
| --- | --- |
| `look` on [index.html](index.html) | `a`, `b` or `c`. The standalone pages select their own look. |
| `theme` | `light` or `dark`. Dark is the default. |
| `frame` | `0` fills the viewport with the app, including the status bar and home indicator. Omit it for the desktop phone frame. |
| `state` | [circle](index.html?look=b&state=circle), [chat](index.html?look=b&state=chat) (default), [reactions](index.html?look=b&state=reactions), [reply](index.html?look=b&state=reply), [library](index.html?look=b&state=library) or [typing](index.html?look=b&state=typing). |

[Clean light reply in Afterglow](look-b.html?theme=light&state=reply&frame=0) shows a sent reply and a second quote ready to send. [Clean dark reactions in Margins](look-c.html?theme=dark&state=reactions&frame=0) opens the menu on Theo’s game.

## Paths into a Circle

**Afterglow** connects the chat to the [Feed](look-b.html?state=feed). Go back twice from chat or choose **Feed & Circle** in the preview. Feed, [Discover](look-b.html?state=discover) and [Circle](look-b.html?state=circle-tab) are permanent segments. Tap the floating cover from any tab to open Night Shift. Hold the cover, then tap its [minus badge](look-b.html?state=bubble-remove) to [hide the shortcut](look-b.html?state=bubble-hidden). Open Feed → Circle to reach the group or restore the shortcut. [Without a Circle](look-b.html?state=circle-tab-nocircle), that same segment offers invite, start and join actions.

**Cadence and Margins** offer the earlier variation under **Circle access**. Try `state=feed`, `discover`, `feed-float-open`, `feed-nocircle`, `feed-remove` or `circle-sheet`. With no membership, tap the separate Circle entry for the sheet or hold it to reveal the minus badge. Select **Not in a Circle** again to restore the entry.

All three access previews have a membership control and a typing demo. [Themed typing](index.html?look=b&state=float-typing&cat=music) uses three inline SVG marks in the current category color. Change `cat` to `music`, `film`, `tv`, `games` or `books`. The Feed references `LXSegmented`, `ListeningNowRail`, `FeedPostRow` and `LXTabBar`.

## App references and scope

- In `Lashly/Social/Circles/CirclesView.swift`, `detailBody` keeps the Circle heading, `pulseHero` and section tabs in a single scroll view. Selecting Chat swaps in `discussionSection` below them. These prototypes give chat a sibling screen with an independent message list and a fixed composer, similar to the input placement in `FeedReviewView`.
- `Theme/LXTheme.swift` supplies the ink and paper palettes (`#0D0D0F` and `#F5F1E8`). The five shelf accents are music `#D96A3B`, film `#F0B33A`, TV `#3D9BFF`, games `#8B5CFF` and books `#2FBF8F`. Small labels mix in the theme’s foreground for contrast.
- `LXTypeface` informs Spectral headings, Inter controls and JetBrains Mono metadata. `LXMaterials` informs the card corners, thin strokes, frosted controls and `lxSheetSurface`. The transform and opacity transitions approximate `LXMotion` spring and pop timing and respect reduced motion.
- `CircleModels.swift` and `CirclesStore.swift` informed the text and spoiler behavior. Rich attachments, replies, tapbacks, typing, read receipts, queue changes, polls and invitations are local simulations. Reloading resets the sample data. Nothing is sent, saved to an account or connected to the iOS app.
- All 16 covers are the supplied JPEGs in `art/`. The local app mark comes from the preview’s existing touch icon. `fonts/` includes the app’s four font files and their SIL Open Font License notices. All resources use relative paths. No build or external requests are needed.
