const escapeHtml = (value) =>
  String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// isExpired: true for users whose paid plan ran out, false for users who never bought premium
export const accountDeletionReminder = ({ name, daysLeft, isExpired, actionUrl }) => {
  const safeName = escapeHtml(name);
  const dayText = daysLeft === 1 ? "1 day" : `${daysLeft} days`;

  const heading = isExpired ? "Your premium has expired" : "Your account is waiting for you";
  const intro = isExpired
    ? `Hey ${safeName}, your DevTinder premium plan has expired, so your connections, chats and profile are on hold.`
    : `Hey ${safeName}, you verified your email but haven't picked a plan yet. DevTinder is premium only, so your account isn't active yet.`;
  const action = isExpired ? "Renew premium" : "Choose a plan";
  const loss = isExpired
    ? "your profile, connections and chats will be deleted for good."
    : "your account will be deleted for good.";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Your DevTinder account will be deleted in ${dayText}</title>
</head>

<body style="
  margin: 0;
  padding: 0;
  background-color: #09090f;
  font-family: Arial, Helvetica, sans-serif;
">

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#09090f">
    <tr>
      <td align="center" style="padding: 35px 12px;">

        <!-- Main container -->
        <table
          role="presentation"
          width="100%"
          cellpadding="0"
          cellspacing="0"
          border="0"
          style="
            max-width: 560px;
            background-color: #111116;
            border: 1px solid #292431;
            border-radius: 16px;
            overflow: hidden;
          "
        >

          <!-- Logo -->
          <tr>
            <td align="center" style="padding: 35px 20px 25px;">
              <img
                src="https://ik.imagekit.io/hczmohsn7/devtinder/logo.png"
                alt="DevTinder"
                width="266"
                style="display: block; width: 100%; max-width: 266px; height: auto; border: 0;"
              />
            </td>
          </tr>

          <tr>
            <td style="padding: 15px 30px 35px;">

              <h1 style="
                margin: 0 0 15px;
                color: #ffffff;
                font-size: 25px;
                line-height: 1.3;
                text-align: center;
              ">
                ${heading}
              </h1>

              <p style="
                margin: 0 0 25px;
                color: #b9afc4;
                font-size: 15px;
                line-height: 1.7;
                text-align: center;
              ">
                ${intro}
              </p>

              <!-- Countdown -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td
                    align="center"
                    bgcolor="#1b1721"
                    style="
                      padding: 18px;
                      background-color: #1b1721;
                      border: 1px solid #302938;
                      border-radius: 9px;
                    "
                  >
                    <p style="margin: 0 0 6px; color: #a9a0b3; font-size: 13px;">
                      Your account will be deleted in
                    </p>
                    <p style="margin: 0; color: #e58bc1; font-size: 28px; font-weight: bold;">
                      ${dayText}
                    </p>
                  </td>
                </tr>
              </table>

              <p style="
                margin: 25px 0 28px;
                color: #a9a0b3;
                font-size: 14px;
                line-height: 1.7;
                text-align: center;
              ">
                If you don't ${isExpired ? "renew" : "buy premium"} before then, ${loss}
              </p>

              <!-- CTA -->
              <table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td
                    align="center"
                    bgcolor="#c13cbb"
                    style="
                      background-color: #c13cbb;
                      background-image: linear-gradient(135deg, #b943ec, #e442a4);
                      border: 1px solid #f1c9f7;
                      border-radius: 18px;
                      box-shadow: 0 0 22px rgba(190, 65, 235, 0.45);
                    "
                  >
                    <a
                      href="${actionUrl}"
                      target="_blank"
                      style="
                        display: inline-block;
                        padding: 15px 30px;
                        color: #ffffff;
                        font-size: 16px;
                        font-weight: bold;
                        text-decoration: none;
                        border-radius: 18px;
                        letter-spacing: 0.2px;
                      "
                    >
                      ${action} &rarr;
                    </a>
                  </td>
                </tr>
              </table>

              <p style="
                margin: 20px 0 0;
                color: #91869e;
                font-size: 12px;
                line-height: 1.6;
                text-align: center;
              ">
                Monthly ₹299 &middot; Yearly ₹3229 (10% off)
              </p>

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding: 25px 20px; border-top: 1px solid #292431;">
              <p style="margin: 0 0 8px; color: #b9afc4; font-size: 12px;">
                Made for developers, by developer Harsh. ❤️
              </p>
              <p style="margin: 0; color: #72697e; font-size: 11px;">
                © 2026 DevTinder. All rights reserved.
              </p>
            </td>
          </tr>

        </table>

      </td>
    </tr>
  </table>

</body>
</html>`;
};
