# <img src="assets/dren-mark.svg" alt="D" width="39" align="absmiddle">RΞЛ Labs

[DREN](https://drenlabs.github.io/) is an open-source desktop app for AI agents, model inspection and fine-tuning. Browse the [desktop application source](https://github.com/drenlabs/DREN) or [try the gallery repair](https://drenlabs.github.io/orbit.html). The [DREN Labs demos](https://drenlabs.github.io/#demos) let you inspect Qwen3-4B, search its tensors, repair a JSONL dataset and configure LoRA adapters.

[Download the 2.68.47 public beta](https://drenlabs.github.io/#downloads) for Windows x64, Apple silicon Macs or Linux x86-64. Setup requires Python 3.11–3.14 and internet access. Read the [setup guide](https://drenlabs.github.io/assets/documentation.html#install) or download the [GPL-3.0-only desktop source](https://github.com/drenlabs/drenlabs.github.io/releases/download/v2.68.47-beta.1/DREN-2.68.47-source.zip).

The previews glide continuously from left to right. Interact with a demo to hold it in place, or swipe to browse. Hover over a recording or tap **Try it** to explore its controls. Move away from the preview, press Escape or choose **Back to video** to resume. Use Enter to try a focused demo and Space to pause or resume its recording. With reduced motion enabled, all four demos appear in a static grid and the recordings start paused.

Each demo runs in the browser using model metadata and sample data. Settings and edits stay on the page. Model inspection uses recorded Qwen3-4B outputs. The LoRA demo counts trainable parameters and shows an illustrative comparison. No training runs in the browser.

[Orbit](https://drenlabs.github.io/orbit.html) replays one agent and a team of four fixing a three-button gallery with the same local Qwen3 4B model. Try your own model by copying the task into DREN Chat and pasting the JSON reply. The page tests the bindings locally. To inspect recorded token probabilities, activations and weights instead, open [Inside a 4B Neural Network](https://huggingface.co/spaces/drenlabs/inside-a-4b-neural-network).

The [swarm replay](https://drenlabs.github.io/#swarm) lets visitors inspect a real DREN run using a fictional livestream listing. Choose an agent to see how it checked the time or channel, then compare its reply with the lead agent’s announcement.

The [one-minute video tour](https://drenlabs.github.io/#tour) shows Harness Inspector, Swarm Capacity, Agent Harness, Document Sources, Model Controls and the experimental DREN Live setup. Select a chapter or click the video to pause and resume.

The page uses plain HTML, CSS and JavaScript. Open `index.html` in a browser to preview the site. The fonts, logo and [demo recordings](assets/native/) are bundled with the page.

[Join DRΞЛ Labs on Discord](https://discord.gg/EWHa7p6uqk) or [read the development roadmap](https://drenlabs.github.io/assets/roadmap.html).
