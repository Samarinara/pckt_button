import { LitElement, html, css, unsafeCSS } from "lit";
import { property, state } from "lit/decorators.js";
import {
  getPublicationByBlogUrl,
  getPublicationByHandle,
  getRecentPost,
  type Publication,
  type DocumentRecord,
} from "./atproto.js";

const PCTK_RED = "#FF5D5B";
const PCTK_BLUE = "#58A7FF";

export class PcktButton extends LitElement {
  static styles = css`
    :host {
      --pckt-font: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      --pckt-radius: 14px;
      --pckt-gap: 2px;
      --pckt-height: 56px;
      --pckt-post-bg: ${unsafeCSS(PCTK_BLUE)};
      --pckt-post-text: #ffffff;
      --pckt-blog-bg: ${unsafeCSS(PCTK_RED)};
      --pckt-blog-text: #ffffff;
      --pckt-accent: ${unsafeCSS(PCTK_BLUE)};
      --pckt-transition: 0.35s cubic-bezier(0.4, 0, 0.2, 1);
      display: inline-block;
      font-family: var(--pckt-font);
      width: 280px;
      min-width: 240px;
    }

    * {
      box-sizing: border-box;
    }

    .wrapper {
      position: relative;
      display: flex;
      height: var(--pckt-height);
      border-radius: var(--pckt-radius);
      overflow: hidden;
      gap: var(--pckt-gap);
      box-shadow:
        0 4px 16px rgba(0, 0, 0, 0.12),
        0 1px 4px rgba(0, 0, 0, 0.08);
      transition: box-shadow var(--pckt-transition);
    }

    .wrapper:hover {
      box-shadow:
        0 8px 28px rgba(0, 0, 0, 0.18),
        0 2px 8px rgba(0, 0, 0, 0.1);
    }

    .half {
      flex: 1 1 50%;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-decoration: none;
      color: inherit;
      cursor: pointer;
      user-select: none;
      transition:
        flex var(--pckt-transition),
        background var(--pckt-transition),
        opacity var(--pckt-transition);
      position: relative;
      overflow: hidden;
      padding: 0 8px;
    }

    .half::before {
      content: "";
      position: absolute;
      inset: 0;
      opacity: 0;
      transition: opacity var(--pckt-transition);
    }

    .half-left {
      background: var(--pckt-post-bg);
      color: var(--pckt-post-text);
      border-radius: calc(var(--pckt-radius) - 1px) 0 0
        calc(var(--pckt-radius) - 1px);
    }

    .half-left::before {
      background: linear-gradient(
        135deg,
        ${unsafeCSS(PCTK_BLUE)}22,
        transparent
      );
    }

    .half-right {
      background: var(--pckt-blog-bg);
      color: var(--pckt-blog-text);
      border-radius: 0 calc(var(--pckt-radius) - 1px)
        calc(var(--pckt-radius) - 1px) 0;
    }

    .half-right::before {
      background: linear-gradient(
        225deg,
        ${unsafeCSS(PCTK_RED)}22,
        transparent
      );
    }

    .wrapper.hover-left .half-left {
      flex: 3 1 75%;
    }

    .wrapper.hover-left .half-right {
      flex: 1 3 25%;
    }

    .wrapper.hover-right .half-left {
      flex: 1 3 25%;
    }

    .wrapper.hover-right .half-right {
      flex: 3 1 75%;
    }

    .half:hover::before {
      opacity: 1;
    }

    .label {
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      opacity: 0.65;
      margin-bottom: 2px;
      position: relative;
      z-index: 1;
      transition: opacity var(--pckt-transition);
    }

    .title {
      font-size: 13px;
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      max-width: 100%;
      text-align: center;
      line-height: 1.3;
      position: relative;
      z-index: 1;
    }

    .half-right .title {
      font-size: 14px;
    }

    .blog-name {
      font-weight: 700;
    }

    .loading-dot {
      display: inline-block;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: currentColor;
      opacity: 0.4;
    }

    .loading-dot:nth-child(1) {
      animation: pulse 1.2s ease-in-out infinite;
    }
    .loading-dot:nth-child(2) {
      animation: pulse 1.2s ease-in-out 0.2s infinite;
    }
    .loading-dot:nth-child(3) {
      animation: pulse 1.2s ease-in-out 0.4s infinite;
    }

    @keyframes pulse {
      0%,
      80%,
      100% {
        opacity: 0.3;
        transform: scale(0.8);
      }
      40% {
        opacity: 1;
        transform: scale(1.2);
      }
    }

    .loading-state,
    .error-state {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
      height: 100%;
      width: 100%;
      font-size: 13px;
      opacity: 0.6;
    }

    .error-state {
      flex-direction: column;
      gap: 2px;
      font-size: 12px;
      opacity: 0.5;
    }

    .badge {
      position: absolute;
      top: 4px;
      right: 6px;
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.06em;
      opacity: 0.25;
      text-transform: uppercase;
      z-index: 1;
    }

    .divider {
      position: absolute;
      left: 50%;
      top: 12%;
      bottom: 12%;
      width: 2px;
      background: rgba(255, 255, 255, 0.15);
      transform: translateX(-50%);
      border-radius: 1px;
      transition: opacity var(--pckt-transition);
      pointer-events: none;
      z-index: 2;
    }

    .wrapper:hover .divider {
      opacity: 0;
    }
  `;

  @property({ type: String, attribute: "blog-url" }) blogUrl?: string;
  @property({ type: String, attribute: "handle" }) handle?: string;
  @property({ type: String, attribute: "blog-name" }) blogName?: string;

  @state() private _loading = true;
  @state() private _error = "";
  @state() private _pub: Publication | null = null;
  @state() private _post: DocumentRecord | null = null;
  @state() private _hoverSide: "left" | "right" | null = null;

  connectedCallback() {
    super.connectedCallback();
    this._load();
  }

  private async _load() {
    this._loading = true;
    this._error = "";

    try {
      let pub: Publication & { did: string; pds: string };

      if (this.blogUrl) {
        const url = this.blogUrl.replace(/\/+$/, "");
        pub = await getPublicationByBlogUrl(url);
      } else if (this.handle) {
        pub = await getPublicationByHandle(this.handle);
      } else {
        throw new Error("Provide either blog-url or handle");
      }

      this._pub = pub;

      const post = await getRecentPost(pub.pds, pub.did);
      this._post = post;
    } catch (e) {
      this._error = e instanceof Error ? e.message : "Failed to load";
    } finally {
      this._loading = false;
    }
  }

  private _blogHref() {
    return this._pub?.url || this.blogUrl || "#";
  }

  private _postHref() {
    if (!this._pub || !this._post) return "#";
    return `${this._pub.url.replace(/\/+$/, "")}${this._post.path}`;
  }

  private _postTitle() {
    return this._post?.title || "Latest Post";
  }

  private _blogName() {
    return this.blogName || this._pub?.name || "Blog";
  }

  render() {
    const wrapperClass =
      this._hoverSide === "left"
        ? "wrapper hover-left"
        : this._hoverSide === "right"
          ? "wrapper hover-right"
          : "wrapper";

    return html`
      <div
        class="${wrapperClass}"
        @mouseleave=${() => (this._hoverSide = null)}
      >
        <div class="divider"></div>

        ${this._loading
          ? html`
              <div class="half half-left loading-state">
                <span class="loading-dot"></span>
                <span class="loading-dot"></span>
                <span class="loading-dot"></span>
              </div>
              <div class="half half-right loading-state">
                <span class="loading-dot"></span>
                <span class="loading-dot"></span>
                <span class="loading-dot"></span>
              </div>
            `
          : this._error
            ? html`
                <a
                  class="half half-left error-state"
                  href=${this._blogHref()}
                  target="_blank"
                  rel="noopener"
                >
                  <span>${this._blogName()}</span>
                </a>
                <a
                  class="half half-right error-state"
                  href=${this._blogHref()}
                  target="_blank"
                  rel="noopener"
                >
                  <span>${this._blogName()}</span>
                </a>
              `
            : html`
                <a
                  class="half half-left"
                  href=${this._postHref()}
                  target="_blank"
                  rel="noopener"
                  @mouseenter=${() => (this._hoverSide = "left")}
                >
                  <span class="label">Latest</span>
                  <span class="title">${this._postTitle()}</span>
                </a>
                <a
                  class="half half-right"
                  href=${this._blogHref()}
                  target="_blank"
                  rel="noopener"
                  @mouseenter=${() => (this._hoverSide = "right")}
                >
                  <span class="label">Blog</span>
                  <span class="title blog-name">${this._blogName()}</span>
                </a>
              `}
      </div>
    `;
  }
}
