// Email preview — dev only (blocked in production by middleware)
// Access at /dev/email-preview

export default function EmailPreviewPage() {
  const BG = "#0A0A0C";
  const SURFACE = "#141416";
  const BORDER = "#2A2A2E";
  const BORDER_S = "#1C1C1F";
  const FG = "#F0F0F2";
  const MUTED = "#A1A1AA";
  const DIM = "#71717A";
  const FONT = "'IBM Plex Sans', -apple-system, BlinkMacSystemFont, sans-serif";
  const MONO = "'IBM Plex Mono', 'SFMono-Regular', Consolas, monospace";
  const LOGO_SVG = `<svg viewBox="0 0 215.65 209.7" width="40" height="39" xmlns="http://www.w3.org/2000/svg" fill="${FG}"><polygon points="73.95 0 47.48 47.94 21 0 0 0 47.48 85.96 94.96 0 73.95 0"/><path d="M145.41,17.46h49.03v49.04h-49.03V17.46ZM128.39,83.51h83.08V.44h-83.08v83.08Z"/><g><path d="M18.6,119.31c-8.66,0-15.7,7.04-15.7,15.69s7.04,15.69,15.7,15.69,15.69-7.04,15.69-15.69-7.04-15.69-15.69-15.69Z"/><path d="M76.36,119.31c-8.65,0-15.69,7.04-15.69,15.69s7.04,15.69,15.69,15.69,15.7-7.04,15.7-15.69-7.04-15.69-15.7-15.69Z"/><path d="M18.59,176.35c-8.65,0-15.69,7.04-15.69,15.69s7.04,15.69,15.69,15.69,15.7-7.04,15.7-15.69-7.04-15.69-15.7-15.69Z"/><path d="M76.36,176.35c-8.65,0-15.69,7.04-15.69,15.69s7.04,15.69,15.69,15.69,15.7-7.04,15.7-15.69-7.04-15.69-15.7-15.69Z"/></g><path d="M143.01,163.98c0,14.84,12.07,26.92,26.92,26.92s26.92-12.07,26.92-26.92-12.07-26.92-26.92-26.92-26.92,12.07-26.92,26.92M124.21,163.98c0-25.21,20.51-45.73,45.73-45.73s45.72,20.51,45.72,45.73-20.51,45.72-45.72,45.72-45.73-20.51-45.73-45.72"/></svg>`;

  const GRAD = "linear-gradient(135deg, #F0F0F2 0%, #A1A1AA 50%, #71717A 100%)";
  const GRAD_H = "linear-gradient(90deg, #F0F0F2 0%, #A1A1AA 40%, #71717A00 100%)";
  const GRAD_BTN = "linear-gradient(135deg, #F0F0F2 0%, #D4D4D8 100%)";
  const displayName = "Alex";
  const today = new Date().toISOString().slice(0, 10);

  const emailHtml = `
    <div style="background: ${BG}; padding: 0; margin: 0;">
      <div style="font-family: ${FONT}; max-width: 520px; margin: 0 auto;">

        <div style="height: 3px; background: ${GRAD};"></div>

        <div style="padding: 28px 32px 24px;">
          <table cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
            <td>
              <table cellpadding="0" cellspacing="0" border="0"><tr>
                <td style="vertical-align: middle;">${LOGO_SVG}</td>
                <td style="padding-left: 12px; font-family: ${MONO}; font-size: 12px; font-weight: 600; letter-spacing: 0.2em; text-transform: uppercase; color: ${FG}; vertical-align: middle;">VEPARTMENT</td>
              </tr></table>
            </td>
            <td style="text-align: right; vertical-align: middle;">
              <div style="display: inline-block; background: ${GRAD_BTN}; padding: 5px 12px;">
                <span style="font-family: ${MONO}; font-size: 9px; font-weight: 600; letter-spacing: 0.12em; color: ${BG};">CONFIRMED</span>
              </div>
            </td>
          </tr></table>
        </div>

        <div style="height: 1px; background: ${GRAD_H}; margin: 0 32px;"></div>

        <div style="padding: 40px 32px 36px;">
          <div style="font-family: ${MONO}; font-size: 9px; text-transform: uppercase; letter-spacing: 0.15em; color: ${FG}; margin-bottom: 16px;">EARLY ACCESS &middot; WAITLIST</div>
          <h1 style="font-family: ${FONT}; font-size: 26px; font-weight: 500; color: ${FG}; margin: 0 0 8px; line-height: 1.25;">Hey ${displayName},</h1>
          <p style="font-family: ${FONT}; font-size: 15px; color: ${MUTED}; line-height: 1.7; margin: 0 0 32px;">
            You're in. We're building the first AI operating system for virtual departments &mdash; and you'll be among the earliest to run it.
          </p>

          <div style="border: 1px solid ${BORDER}; margin-bottom: 32px;">
            <div style="height: 2px; background: ${GRAD};"></div>
            <div style="background: ${SURFACE}; padding: 16px 24px; border-bottom: 1px solid ${BORDER_S};">
              <table cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
                <td style="font-family: ${MONO}; font-size: 9px; text-transform: uppercase; letter-spacing: 0.14em; color: ${MUTED};">BETA ACCESS PASS</td>
                <td style="text-align: right; font-family: ${MONO}; font-size: 9px; letter-spacing: 0.08em; color: ${DIM};">${today}</td>
              </tr></table>
            </div>
            <div style="padding: 24px;">
              <table cellpadding="0" cellspacing="0" border="0" width="100%">
                <tr>
                  <td style="width: 50%; vertical-align: top; padding-right: 12px;">
                    <div style="font-family: ${MONO}; font-size: 8px; text-transform: uppercase; letter-spacing: 0.14em; color: ${DIM}; margin-bottom: 6px;">LAUNCH DATE</div>
                    <div style="font-family: ${MONO}; font-size: 18px; font-weight: 600; color: ${FG}; letter-spacing: 0.02em;">15.06.2026</div>
                    <div style="font-family: ${MONO}; font-size: 10px; color: ${DIM}; margin-top: 2px;">09:00 CEST</div>
                  </td>
                  <td style="width: 50%; vertical-align: top; padding-left: 12px; border-left: 1px solid ${BORDER_S};">
                    <div style="font-family: ${MONO}; font-size: 8px; text-transform: uppercase; letter-spacing: 0.14em; color: ${DIM}; margin-bottom: 6px;">FIRST DEPARTMENT</div>
                    <div style="font-family: ${FONT}; font-size: 16px; font-weight: 500; color: ${FG};">Brand Identity</div>
                    <div style="font-family: ${MONO}; font-size: 10px; color: ${DIM}; margin-top: 2px;">Full stack</div>
                  </td>
                </tr>
              </table>
              <div style="border-top: 1px dashed ${BORDER}; margin: 20px 0;"></div>
              <table cellpadding="0" cellspacing="0" border="0" width="100%">
                <tr>
                  <td style="width: 50%; vertical-align: top; padding-right: 12px;">
                    <div style="font-family: ${MONO}; font-size: 8px; text-transform: uppercase; letter-spacing: 0.14em; color: ${DIM}; margin-bottom: 6px;">STATUS</div>
                    <div style="font-family: ${MONO}; font-size: 13px; font-weight: 500; color: ${FG};">&#9632; Registered</div>
                  </td>
                  <td style="width: 50%; vertical-align: top; padding-left: 12px; border-left: 1px solid ${BORDER_S};">
                    <div style="font-family: ${MONO}; font-size: 8px; text-transform: uppercase; letter-spacing: 0.14em; color: ${DIM}; margin-bottom: 6px;">MEMBER TIER</div>
                    <div style="font-family: ${FONT}; font-size: 13px; font-weight: 500; color: ${FG};">Founding Member</div>
                  </td>
                </tr>
              </table>
            </div>
          </div>

          <div style="margin-bottom: 32px;">
            <div style="font-family: ${MONO}; font-size: 9px; text-transform: uppercase; letter-spacing: 0.12em; color: ${DIM}; margin-bottom: 18px;">WHAT YOU'LL GET</div>
            <table cellpadding="0" cellspacing="0" border="0" width="100%">
              <tr>
                <td style="padding-bottom: 16px; vertical-align: top; width: 28px;">
                  <div style="width: 18px; height: 18px; background: ${GRAD_BTN}; text-align: center; line-height: 18px; font-family: ${MONO}; font-size: 9px; font-weight: 600; color: ${BG};">1</div>
                </td>
                <td style="padding-bottom: 16px; padding-left: 12px; vertical-align: top;">
                  <div style="font-family: ${FONT}; font-size: 13px; font-weight: 500; color: ${FG}; margin-bottom: 2px;">Early access before public launch</div>
                  <div style="font-family: ${FONT}; font-size: 12px; color: ${DIM}; line-height: 1.5;">Be first to deploy AI-powered virtual departments</div>
                </td>
              </tr>
              <tr>
                <td style="padding-bottom: 16px; vertical-align: top; width: 28px;">
                  <div style="width: 18px; height: 18px; background: ${GRAD_BTN}; text-align: center; line-height: 18px; font-family: ${MONO}; font-size: 9px; font-weight: 600; color: ${BG};">2</div>
                </td>
                <td style="padding-bottom: 16px; padding-left: 12px; vertical-align: top;">
                  <div style="font-family: ${FONT}; font-size: 13px; font-weight: 500; color: ${FG}; margin-bottom: 2px;">Founding member status</div>
                  <div style="font-family: ${FONT}; font-size: 12px; color: ${DIM}; line-height: 1.5;">Shape the product roadmap with direct feedback</div>
                </td>
              </tr>
              <tr>
                <td style="vertical-align: top; width: 28px;">
                  <div style="width: 18px; height: 18px; background: ${GRAD_BTN}; text-align: center; line-height: 18px; font-family: ${MONO}; font-size: 9px; font-weight: 600; color: ${BG};">3</div>
                </td>
                <td style="padding-left: 12px; vertical-align: top;">
                  <div style="font-family: ${FONT}; font-size: 13px; font-weight: 500; color: ${FG}; margin-bottom: 2px;">Your first virtual brand department</div>
                  <div style="font-family: ${FONT}; font-size: 12px; color: ${DIM}; line-height: 1.5;">Strategy, visual identity, positioning &mdash; fully operational</div>
                </td>
              </tr>
            </table>
          </div>

          <div style="height: 1px; background: ${GRAD_H}; margin-bottom: 28px;"></div>

          <div style="margin-bottom: 28px;">
            <div style="font-family: ${MONO}; font-size: 9px; text-transform: uppercase; letter-spacing: 0.12em; color: ${DIM}; margin-bottom: 12px;">WHAT IS VEPARTMENT</div>
            <p style="font-family: ${FONT}; font-size: 13px; color: ${MUTED}; line-height: 1.7; margin: 0;">
              An AI-native operating system that runs entire business departments &mdash; brand, marketing, viral, sustainability, sales. Each department is powered by specialized AI agents organized in a hierarchical system. You configure the strategy. They execute at scale.
            </p>
          </div>

          <div style="background: ${SURFACE}; border-left: 2px solid ${FG}; padding: 16px 20px;">
            <p style="font-family: ${FONT}; font-size: 12px; color: ${MUTED}; line-height: 1.6; margin: 0;">
              We'll send your access credentials before June 15. No action needed from you until then.
            </p>
          </div>
        </div>

        <div style="height: 1px; background: ${GRAD_H}; margin: 0 32px;"></div>
        <div style="padding: 24px 32px;">
          <table cellpadding="0" cellspacing="0" border="0" width="100%"><tr>
            <td style="font-family: ${MONO}; font-size: 9px; color: ${DIM}; letter-spacing: 0.1em;">VEPARTMENT.COM</td>
            <td style="text-align: right; font-family: ${MONO}; font-size: 9px; color: ${DIM}; letter-spacing: 0.08em;">AI-NATIVE OPERATING SYSTEM</td>
          </tr></table>
        </div>

        <div style="height: 2px; background: ${GRAD};"></div>
      </div>
    </div>
  `;

  return (
    <div style={{ background: "#18181B", minHeight: "100vh", padding: "40px 0" }}>
      <div style={{ maxWidth: 600, margin: "0 auto" }}>
        <div style={{ fontFamily: "IBM Plex Mono, monospace", fontSize: 11, color: "#71717A", letterSpacing: "0.1em", textTransform: "uppercase" as const, marginBottom: 16, paddingLeft: 8 }}>
          EMAIL PREVIEW — WAITLIST CONFIRMATION
        </div>
        <div dangerouslySetInnerHTML={{ __html: emailHtml }} />
      </div>
    </div>
  );
}
