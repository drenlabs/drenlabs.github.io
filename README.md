# <img src="assets/dren-mark.svg" alt="D" width="39" align="absmiddle">RΞЛ Labs

[DREN](https://drenlabs.github.io/) is a desktop app for inspecting and fine-tuning local AI models. The [DREN Labs demos](https://drenlabs.github.io/#first-token) let you replay a single-weight edit, inspect Qwen3-4B, search its tensors, estimate memory use and configure LoRA adapters.

Hover over a desktop video or tap **Try it** to explore its controls. Move away from the preview, press Escape or choose **Back to video** to resume. Use Enter to try a focused demo and Space to pause or resume its recording. With reduced motion enabled, the recordings start paused.

Each demo runs in the browser using model metadata and sample data. Settings and edits stay on the page. The memory planner estimates weights and KV cache without runtime overhead. The LoRA demo counts trainable parameters without running a training job.

The page uses plain HTML, CSS and JavaScript. Open `index.html` in a browser to preview the site. The fonts, logo and [demo recordings](assets/native/) are bundled with the page.

## First-token replay

[Inside a LoRA edit](https://drenlabs.github.io/#first-token) uses a local Qwen3-4B-Instruct-2507 NF4 recording. We taught the model that “Pink” means ready in a fictional studio using a single example. The same prompt appears in training and playback. This demonstration measures the change on that example only.

We froze the checkpoint and fitted a rank-one LoRA update to block 35’s MLP down projection. Training updated matrix A and six rows of B in four AdamW steps. We then scaled B from 0 to 1 in increments of 0.05. A second pass at each setting zeroed B[2037, 0], the entry with the largest effect on the Pink versus Green logit margin at full strength. All other settings stayed the same. No adapter files are needed in the browser.

The slider selects one of the 21 measured strengths. The curves connect recorded probability samples for three tokens from the full first-token distribution. Greedy decoding determines the answer. **Inspect a weight** opens controls for zeroing or restoring the selected entry and shows the RMS of the last input token at 37 stages. Only the final normalized reading differs across runs, so the first 36 values are stored once in `assets/recording.js`. At 40% strength, setting the selected weight to zero changes the answer from Pink to Green.
