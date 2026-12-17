<p align="center"><img src="static/images/isyourrefrigerator.online_logo.png" alt="IsYourRefrigerator.online" width="160"></p>

# IsYourRefrigerator.online

Your Freezers. Your Rules. The website for my self-hosted game servers: <https://isyourrefrigerator.online>

| Page | What it does |
|---|---|
| [Home](https://isyourrefrigerator.online/) | Game servers with live status and addresses, the crew, and how to get your own server |
| [Minecraft](https://isyourrefrigerator.online/minecraft/) | Server details, modpack downloads and the live world map |
| [Project Zomboid](https://isyourrefrigerator.online/zomboid/) | Server details, mod list and shared checklists that sync live |
| [Privacy](https://isyourrefrigerator.online/privacy.html) | Privacy and hosting |

## What changed in `refresh`

- New dark colours, based on the Pelican panel, on the familiar layout
- A Dashboard page links every tool and page, each with its own icon. The Dashboard button sits in the header of every page
- Online servers are listed first, each with who hosts it. Long lists open in steps of six
- Layouts for phones, tablets, laptops and wide screens (breakpoints: 768 and 1100 px)
- Server names, ports and status come from the server instead of being written in the pages
- The GIF is now a video of 316 kB instead of 3.6 MB. It starts after the page has loaded, and a click on it pauses it
- Fonts are hosted here instead of by Google, and cut down to what the site uses
- Pages no longer jump while loading
- One stylesheet and one shared script replace the separate header, footer and layout files

## How it works

Plain HTML, CSS and JavaScript, without a framework or build step.

The pages contain placeholders such as `{{header}}`, `{{servers}}` and `{{icon:map}}`. A small Node.js server fills them in, so a page arrives complete in one request. That server is not part of this repository, so opening a file directly in a browser shows the placeholders.

```text
index.html            Homepage
privacy.html          Privacy and hosting
minecraft/            Minecraft page and map script
zomboid/              Zomboid page, checklists and their script
static/site.js        Copy buttons, server status, the server list
static/style/         Shared stylesheet
static/font/          Fonts: a small core file, and an extended file for other characters
static/images/        Logos, avatars and the panel recording
```

### Buttons

| Class | Use |
|---|---|
| `btn-blue` | The main action |
| `btn-dark` | Other actions, in a darker shade of the same blue |
| `btn-outline` | Links to other places |

## License

[MIT](LICENSE). The fonts Inter, League Spartan and Cascadia Code are available under the SIL Open Font License.
