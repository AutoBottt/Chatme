# ChatMe

ChatMe is a messaging app that runs in the browser. It has a chat list on the left, a conversation on the right, message bubbles with delivery ticks, emoji, photo sharing, dark mode and a phone layout.

I built it with plain HTML, CSS and JavaScript. There is no framework, no build step and no server, so the whole project is a handful of files you can read top to bottom in an evening.

> **Heads up:** ChatMe is a front-end project. The contacts are simulated: they read your message, show a typing indicator and send back a canned reply. Everything is saved in your browser, nothing is sent over the internet. See [What this is (and isn't)](#what-this-is-and-isnt) for how to turn it into a real multi-user app.

ChatMe is an independent project. It is not affiliated with WhatsApp or Meta.

---

## Screenshots

All screenshots below are taken from the running app.

| Welcome screen | A conversation |
| :---: | :---: |
| ![Welcome screen](screenshots/01-welcome.png) | ![Conversation](screenshots/04-reply-received.png) |

| Contact is typing | Photo message |
| :---: | :---: |
| ![Typing indicator](screenshots/03-typing-indicator.png) | ![Photo message](screenshots/08-photo-message.png) |

| Emoji picker | Message options |
| :---: | :---: |
| ![Emoji picker](screenshots/05-emoji-picker.png) | ![Message menu](screenshots/06-message-menu.png) |

| Replying to a message | Search |
| :---: | :---: |
| ![Reply quote](screenshots/07-reply-quote.png) | ![Search](screenshots/13-search.png) |

| Dark mode | Group chat (dark) |
| :---: | :---: |
| ![Dark mode](screenshots/09-dark-mode.png) | ![Group chat](screenshots/10-group-chat-dark.png) |

| New chat | Brand new contact |
| :---: | :---: |
| ![New chat dialog](screenshots/11-new-chat.png) | ![New contact chat](screenshots/12-new-contact-chat.png) |

| Phone: chat list | Phone: conversation |
| :---: | :---: |
| <img src="screenshots/14-mobile-list.png" width="300" alt="Mobile chat list"> | <img src="screenshots/15-mobile-chat.png" width="300" alt="Mobile conversation"> |

The sunset picture in the photo screenshot is a sample image generated just for the demo.

---

## Features

**Chatting**
- Chat list sorted by latest message, with unread badges, last-message preview and smart times (`12:47 pm`, `Yesterday`, `Saturday`, a date)
- Message bubbles with tails, day separators ("Today", "Yesterday") and sender names in group chats
- Delivery ticks: one grey tick (sent), two grey ticks (delivered), two blue ticks (read)
- "typing..." in the chat header, in the chat list, and as animated dots in the conversation
- Reply to a message (the quoted message appears inside your bubble)
- Copy a message, delete a message, clear a chat, delete a chat
- Send photos (they are shrunk in the browser first so they fit in storage), click a photo to view it full size
- Emoji picker with four categories
- Links in messages become clickable
- Unsent text is remembered per chat (drafts)

**Finding things**
- Search by contact name or by anything written in a chat
- Filters: All, Unread, Groups

**Look and feel**
- Layout and colour scheme modelled on a classic messaging app: green accent, light-green outgoing bubbles, white incoming bubbles, a doodle background
- Light and dark theme (follows your system on first visit, then remembers your choice)
- Fully responsive: on a phone the chat list and conversation become two screens with a back button
- Keyboard: `Enter` sends, `Shift + Enter` adds a new line, `Esc` closes menus, dialogs, the emoji panel, and finally the chat

**Housekeeping**
- Edit your profile name and "about" text
- Start a new chat with any name
- Everything is saved in `localStorage`
- "Reset demo data" in the menu brings the sample chats back

---

## What this is (and isn't)

| | ChatMe today |
| --- | --- |
| UI and interactions | Complete |
| Storing chats | In your browser only (`localStorage`) |
| Other people | Simulated. Contacts reply with canned messages |
| Accounts, phone numbers, login | Not included |
| Real-time messaging between devices | Not included |
| End-to-end encryption | Not included (nothing leaves your device) |

Real messaging between two people needs a server that stores messages and pushes them to the other person. Vercel hosts the static site very well, but it does not keep a long-running connection open, so a real-time version should pair it with a service built for that. See [Making it a real chat app](#making-it-a-real-chat-app).

---

## Project structure

```
chatme/
├── index.html          Page skeleton: sidebar, conversation, empty modal/menu containers
├── css/
│   └── style.css       All styling, colours as CSS variables, dark theme, phone layout
├── js/
│   └── app.js          State, rendering and event handling
├── assets/
│   └── logo.svg        The ChatMe logo (also used as the favicon)
├── screenshots/        Pictures of the app running (used by this README)
├── vercel.json         Vercel settings (clean URLs, security headers, caching)
├── package.json        Convenience scripts: `npm start`, `npm run deploy`
└── README.md           This file
```

---

## How it works

### 1. One object holds everything

`js/app.js` keeps all data in a single `state` object:

```js
state = {
  me:    { name, about },
  theme: 'light' | 'dark',
  chats: [
    {
      id, name, about, color,
      isGroup, members,          // groups only
      online, lastSeen, unread,
      replies,                   // canned replies for this contact
      messages: [
        { id, from: 'me' | 'them', type: 'text' | 'image',
          text, src, w, h,       // text, or a photo
          ts, status,            // status: sent | delivered | read
          sender,                // who wrote it, in groups
          replyTo }              // quoted message, if any
      ]
    }
  ]
}
```

Whenever something changes, `save()` writes the object to `localStorage` under the key `chatme.v1`.

### 2. Rendering is "rebuild the HTML"

There is no virtual DOM. A few small functions turn state into HTML strings and put them on the page:

| Function | Draws |
| --- | --- |
| `renderList()` | The chat list, with search and filters applied |
| `renderHeader()` | Name, avatar and the online / typing / last seen line |
| `renderMessages()` | Day separators, bubbles, ticks and the typing dots |
| `renderReplyBar()` | The quoted message above the input box |
| `refresh()` | Calls the right ones after a change |

All user text goes through `esc()` before it is placed in HTML, so a message like `<b>hi</b>` shows as text instead of running as markup.

### 3. How the fake conversation works

When you send a message, `simulateReply()` plays out a short script with timers:

```
0.0s   your message appears with one tick (sent)
0.45s  two grey ticks (delivered)
1.2s   two blue ticks (read) and "typing..." starts
~2-5s  the reply arrives (longer replies show typing for longer)
```

`buildReply()` chooses the reply. It looks for a greeting, a "how are you", thanks, a goodbye or a question mark, and otherwise falls back to the contact's own list of replies, so Mom sounds different from Aarav. Photos get a photo-related reply. In a group chat a random member answers.

If the reply arrives while you are looking at another chat, the unread badge goes up, a small toast shows the message and the browser tab title becomes `(1) ChatMe`.

### 4. Layout and theming

Every colour in `css/style.css` is a CSS variable declared at the top, once for light and once for `[data-theme="dark"]`. Switching theme only changes `data-theme` on the `<html>` element, so no component needs its own dark styles.

The bubble tails are `clip-path` triangles. The timestamp sits inside the bubble using an invisible `.spacer` at the end of the text, which keeps short and long messages looking right. The chat background is a small SVG pattern embedded in the CSS.

On screens narrower than 800px the conversation panel slides over the chat list, and the back arrow brings the list back.

---

## Run it on your computer

You don't need to install anything to try it. Double-click `index.html` and it opens in your browser.

If you prefer a local server (closer to how it runs when deployed):

```bash
cd <project-folder>
npx serve .
# or
python3 -m http.server 3000
```

Then open the address it prints (for example `http://localhost:3000`).

---

## Deploy to Vercel

ChatMe is a static site, so Vercel needs no build command and no framework preset.

### Option A: Vercel CLI (fastest)

```bash
npm install -g vercel     # once
cd <project-folder>
vercel login              # once
vercel                    # preview deployment
vercel --prod             # production deployment
```

When it asks questions, answer:

| Question | Answer |
| --- | --- |
| Set up and deploy? | `Y` |
| Link to existing project? | `N` |
| Project name | `chatme` |
| In which directory is your code located? | `./` |
| Override settings? | `N` |

Vercel prints your live URL, for example `https://chatme.vercel.app`.

### Option B: GitHub + Vercel dashboard

1. Create a new GitHub repository and push this folder:
   ```bash
   cd <project-folder>
   git init
   git add .
   git commit -m "ChatMe first version"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<repo-name>.git
   git push -u origin main
   ```
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. Leave **Framework Preset** as `Other`, leave Build Command and Output Directory empty, and press **Deploy**.

Every push to `main` after this deploys automatically.

### What `vercel.json` does

- `cleanUrls` removes `.html` from addresses
- Adds basic security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`)
- Lets browsers cache CSS, JS and images for an hour

---

## Make it your own

**Change the colours.** Edit the variables at the top of `css/style.css`. The main ones are `--accent`, `--bubble-out`, `--bubble-in` and `--bg-chat`.

**Change the name or logo.** Replace `ChatMe` in `index.html` and `js/app.js` (search for it), and swap `assets/logo.svg`.

**Add or change the sample contacts.** Edit the `seed()` function in `js/app.js`. Each contact has a `replies` array, so give it a personality by changing those lines.

**Add emoji.** The lists live in the `EMOJI` object in `js/app.js`. Separate emoji with spaces.

**Reset the data.** Use *Menu > Reset demo data*, or clear the site's storage in your browser's developer tools.

---

## Making it a real chat app

The UI is ready for a real backend. These are the places to change:

| Today | Replace with |
| --- | --- |
| `load()` / `save()` read and write `localStorage` | Fetch chats from your backend and save new messages to it |
| `simulateReply()` pretends the other person answers | Subscribe to new messages from a real-time service and call `receive()` when one arrives |
| `state.me` is just a name | A real signed-in user |

A good, free-to-start combination with Vercel is **Supabase** (database, login and real-time subscriptions) or **Firebase** (Firestore + Authentication). Because the render functions only read from `state`, you can keep them as they are and only change where `state` comes from.

Other things worth adding next: voice notes, document attachments, message search inside a chat, message reactions, read receipts that come from the other person, push notifications and a proper group creation screen.

---

## Browser support

Works in current versions of Chrome, Edge, Firefox and Safari, on desktop and on phones. It uses CSS variables, `clip-path`, `localStorage` and `<canvas>` (to shrink photos), all of which are widely supported.

---

## License

MIT. Use it, change it, learn from it.

---

## Author

Rhythm Batra
