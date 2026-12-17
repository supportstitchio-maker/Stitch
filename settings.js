let appPrefs = {
          theme: 'light',
          // Accounts are always private: every connection request must be accepted manually (see
          // acceptRequest in chat.js) before two users can message/connect
          accountPrivacy: 'Private',
          notifReminders: true,
          notifMessages: true,
          notifEmail: false
        };

        // ---- Theme toggle ----
        function applyThemeColorMeta(){
          const isDark = document.body.classList.contains('dark-mode');
          // every theme-color tag (including the phone-dark one in index.html) follows the chosen theme
          // One fresh tag (no media query) so Chrome re-reads the colour for the status bar and the sign-in window bar
          const first = document.querySelector('meta[name="theme-color"]');
          document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.remove());
          const tc = document.createElement('meta');
          tc.setAttribute('name', 'theme-color');
          tc.setAttribute('content', isDark ? '#121212' : '#ffffff');
          (first && first.parentNode ? first.parentNode : document.head).appendChild(tc);
          const colorSchemeMeta = document.querySelector('meta[name="color-scheme"]');
          if (colorSchemeMeta) colorSchemeMeta.setAttribute('content', isDark ? 'dark' : 'light');
        }

        function toggleTheme(){
          appPrefs.theme = appPrefs.theme === 'light' ? 'dark' : 'light';
          document.body.classList.toggle('dark-mode', appPrefs.theme === 'dark');
          if (document.documentElement) document.documentElement.classList.toggle('dark-mode', appPrefs.theme === 'dark');
          try { localStorage.setItem('stitchTheme', appPrefs.theme); localStorage.setItem('stitchThemeUser', '1'); } catch (e) {}
          applyThemeColorMeta();
          if (typeof currentOverlayKind !== 'undefined' && currentOverlayKind === 'profileMenu') rerenderOverlayKeepScroll('profileMenu');
          queueSaveUserState();
        }
        // Sidebar sun/moon button: flips light/dark right where you are
        function toggleThemeQuick(){ toggleTheme(); }
        // Sun / moon pair in the desktop rail: pick a mode directly
        // Until the person picks a theme in Settings, follow the phone's dark / light setting live
        try {
          const mqDark = window.matchMedia('(prefers-color-scheme: dark)');
          const onSystemTheme = () => {
            try { if (localStorage.getItem('stitchThemeUser') === '1') return; } catch (e) {}
            appPrefs.theme = mqDark.matches ? 'dark' : 'light';
            document.body.classList.toggle('dark-mode', appPrefs.theme === 'dark');
            document.documentElement.classList.toggle('dark-mode', appPrefs.theme === 'dark');
            applyThemeColorMeta();
          };
          if (mqDark.addEventListener) mqDark.addEventListener('change', onSystemTheme); else if (mqDark.addListener) mqDark.addListener(onSystemTheme);
        } catch (e) {}
        function setThemeQuick(mode){ if ((appPrefs.theme === 'dark') !== (mode === 'dark')) toggleTheme(); }

        // Re-draws a settings screen after a toggle without jumping back to the top
        function rerenderOverlayKeepScroll(kind){
          const scroller = document.querySelector('#overlay .overflow-y-auto');
          const top = scroller ? scroller.scrollTop : 0;
          openOverlay(kind);
          const fresh = document.querySelector('#overlay .overflow-y-auto');
          if (fresh) {
            fresh.scrollTop = top;
            requestAnimationFrame(() => { fresh.scrollTop = top; });
          }
        }

        // ---- Notification preferences screen ----
        // Which switch a notification belongs to. Calls, connection requests and anything unknown are
        // never blocked, so nobody misses a ringing call or an account notice by switching these off.
        //   'messages'  -> "New messages"
        //   'reminders' -> "Reminders and updates"
        function notifCategoryOf(o){
          o = o || {};
          const kind = String(o.kind || ''), type = String(o.type || ''), tag = String(o.tag || ''), src = String(o.source || '');
          if (kind === 'call' || type === 'connect_request' || type === 'connect_accepted' || type === 'call_attempt' || type === 'missed_call') return 'always';
          if (kind === 'notification') return 'always';
          if (kind === 'message' || kind === 'classMessage' || kind === 'group_event' || kind === 'collab_add' || kind === 'collab_remove' || type === 'group' || src === 'messages' || /^(msg|class-msg|group-event|collab-)/.test(tag)) return 'messages';
          if (kind === 'lecture' || kind === 'lecture-scheduled' || type.indexOf('meeting_') === 0 || type === 'admin_message' || /^(study-reminder|lecture|meeting)/.test(tag)) return 'reminders';
          if (type === 'info' && (o.icon === 'bell' || o.icon === 'clock' || o.icon === 'bot')) return 'reminders';
          return 'always';
        }
        function notifPrefAllows(category){
          if (category === 'messages') return appPrefs.notifMessages !== false;
          if (category === 'reminders') return appPrefs.notifReminders !== false;
          if (category === 'email') return appPrefs.notifEmail === true;
          return true;
        }
        function notifAllowedFor(o){ return notifPrefAllows(notifCategoryOf(o)); }

        // The service worker shows push notifications while the app may be closed, and it can't read
        // appPrefs. So the choices are copied into a small cache entry it can read.
        async function syncNotifPrefsToWorker(){
          try {
            if (!('caches' in window)) return;
            const cache = await caches.open('stitch-prefs');
            await cache.put('/__notif-prefs.json', new Response(JSON.stringify({
              messages: appPrefs.notifMessages !== false,
              reminders: appPrefs.notifReminders !== false,
              at: Date.now()
            }), { headers: { 'Content-Type': 'application/json' } }));
          } catch (e) {}
        }

        async function toggleNotifPref(key, screenKind){
          appPrefs[key] = !appPrefs[key];
          rerenderOverlayKeepScroll(screenKind || 'profileMenu');
          queueSaveUserState();
          syncNotifPrefsToWorker();
          // Switching messages/reminders on should actually make this device able to receive them
          if (appPrefs[key] && (key === 'notifMessages' || key === 'notifReminders')) {
            try { if (typeof pushStatus === 'function' && pushStatus() === 'default' && typeof enablePushNotifications === 'function') await enablePushNotifications(); } catch (e) {}
          }
          if (key === 'notifEmail' && appPrefs.notifEmail) {
            try { pushInAppNotification('Email notifications on', 'You will get a daily email with what you missed.'); } catch (e) {}
          }
        }

        function notificationSettingsRow(icon, iconBg, iconColor, label, sub, checked, onclick){
          return `
            <div class="w-full flex items-center gap-3 py-3">
              <div class="w-11 h-11 rounded-2xl ${iconBg} flex items-center justify-center ${iconColor} flex-shrink-0">${Icon(icon,'w-5 h-5')}</div>
              <div class="flex-1 min-w-0">
                <div class="text-[15px] font-semibold text-gray-900">${label}</div>
                ${sub ? `<div class="text-xs text-gray-400 mt-0.5">${sub}</div>` : ''}
              </div>
              <button onclick="${onclick}" class="relative flex-shrink-0" style="width:44px;height:24px;border-radius:9999px;border:1px solid ${checked ? 'transparent' : '#d1d5db'};background:${checked ? `linear-gradient(135deg, ${NAVY} 0%, ${ROYAL} 100%)` : '#e5e7eb'};box-shadow:inset 0 1px 2px rgba(0,0,0,0.08);transition:background .15s ease;">
                <span data-sw="${checked ? 1 : 0}" data-swx="20" style="position:absolute;top:1px;left:1px;width:20px;height:20px;border-radius:9999px;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,0.35);transform:translateX(${checked ? '20px' : '0'});transition:transform .5s cubic-bezier(.34,1.56,.64,1);"></span>
              </button>
            </div>`;
        }

        function notificationSettingsHTML(){
          return `
            <div class="flex-1 overflow-y-auto no-scrollbar">
            ${overlayHeader('Notifications', '20px', null, null, { hideOnScroll:true, right: true, deskCrumb: [['Settings', "openOverlay('profileMenu')"], ['Notifications']] })}
            <div class="p-5">
              <div class="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Notifications</div>
              <div class="rounded-2xl border border-gray-100 divide-y px-4 bg-white shadow-sm">
                ${notificationSettingsRow('bell','bg-amber-100','text-amber-600','Reminders and updates','Session reminders plus app news and updates', appPrefs.notifReminders, "toggleNotifPref('notifReminders','notificationSettings')")}
                ${notificationSettingsRow('comment','bg-emerald-100','text-emerald-600','New messages','Direct messages and chat', appPrefs.notifMessages, "toggleNotifPref('notifMessages','notificationSettings')")}
                ${notificationSettingsRow('mail','bg-amber-50','text-amber-500','Email notifications','Receive updates via email', appPrefs.notifEmail, "toggleNotifPref('notifEmail','notificationSettings')")}
              </div>
            </div>
            </div>`;
        }

        let savedTab = 'posts';

        // ---- Saved items overlay ----
        function openSavedItems(tab){
          savedTab = tab || 'posts';
          openOverlay('savedItems');
        }

        function setSavedTab(t){
          savedTab = t;
          renderSavedItemsOverlay();
        }

        function renderSavedItemsOverlay(){
          const ov = document.getElementById('overlay');
          if (ov && !ov.classList.contains('hidden') && ov.querySelector('#saved-items-body')) {
            ov.innerHTML = savedItemsHTML();
          }
        }

        function savedTabBtn(key, label){
          const active = savedTab === key;
          return `<button onclick="setSavedTab('${key}')" class="flex-1 py-2.5 text-sm font-semibold saved-tab-btn" style="background:none;border:none;border-radius:0;box-shadow:none;color:${active ? NAVY : '#6b7280'};border-bottom:2px solid ${active ? NAVY : 'transparent'};">${label}</button>`;
        }

        function savedEmptyState(text){
          return `<div class="text-center text-gray-500 text-sm" style="padding:36px 24px;">${text}</div>`;
        }

        function savedItemsHTML(){
          const savedPosts = feedPosts.filter(p => p.saved);
          const savedJobs = allJobs().filter(j => j.saved);
          return `
            <div class="flex-1 overflow-y-auto no-scrollbar">
            ${overlayHeader('Saved', '20px', "openOverlay('profileMenu')", null, { hideOnScroll:true, right: true, deskCrumb: [['Settings', "openOverlay('profileMenu')"], ['Saved']] })}
            <div class="px-5 pb-3 flex flex-shrink-0" style="padding-top:20px;">
              ${savedTabBtn('posts','Posts')}
              ${savedTabBtn('career','Career')}
            </div>
            <div id="saved-items-body" class="p-5">
              ${savedTab === 'posts'
                ? (savedPosts.length ? `<div class="profile-thumb-grid">${savedPosts.map(p => profileGridItem(p,'saved')).join('')}</div>` : savedEmptyState('No saved posts yet. Tap the bookmark icon on a post to save it here.'))
                : (savedJobs.length ? savedJobs.map(jobCard).join('') : savedEmptyState('No saved career opportunities yet. Tap the bookmark icon on a listing to save it here.'))}
            </div>
            </div>`;
        }

        // ---- Blocked accounts overlay ----
        function renderBlockedAccountsOverlay(){
          const ov = document.getElementById('overlay');
          if (ov && !ov.classList.contains('hidden') && ov.querySelector('#blocked-accounts-body')) {
            ov.innerHTML = blockedAccountsHTML();
          }
        }

        function blockedAccountRow(b){
          return `
            <div class="flex items-center gap-3 py-3">
              <div class="w-11 h-11 rounded-full ${b.avatarBg} flex items-center justify-center text-gray-600 flex-shrink-0 overflow-hidden">${avatarInnerHTML(b,'w-5 h-5')}</div>
              <div class="flex-1 min-w-0 text-[15px] text-gray-900 truncate">${escapeHtml(b.name)}</div>
              <button onclick="unblockAccount('${escapeForJsAttr(b.name)}')" class="text-sm font-semibold px-4 py-1.5 rounded-full flex-shrink-0" style="background:rgba(10,37,64,0.08);color:${NAVY};border:1.5px solid ${NAVY};">Unblock</button>
            </div>`;
        }

        function blockedAccountsHTML(){
          return `
            <div class="flex-1 overflow-y-auto no-scrollbar">
            ${overlayHeader('Blocked', '20px', "openOverlay('profileMenu')", null, { hideOnScroll:true, right: true, deskCrumb: [['Settings', "openOverlay('profileMenu')"], ['Blocked']] })}
            <div id="blocked-accounts-body" class="px-5 pb-5" style="padding-top:0;margin-top:-10px;">
              ${blockedAccounts.length
                ? `<div class="flat-list rounded-2xl border border-gray-100 divide-y px-4 bg-white shadow-sm">${blockedAccounts.map(blockedAccountRow).join('')}</div>`
                : savedEmptyState("You haven't blocked anyone. Blocked accounts will appear here.")}
            </div>
            </div>`;
        }

        // ---- Legal pages (terms + privacy policy) ----
        // Single source of truth: the in-app pages (Profile -> Terms / Privacy) AND the pre-login
        // Terms modal + footer Privacy modal (games.js) all render from these section lists.
        const LEGAL_LAST_UPDATED = 'December 2026';
        const LEGAL_SUPPORT_EMAIL = 'support.stitch.io@gmail.com';
        function legalPlanPricesText(){
          try {
            if (typeof CAREER_PLANS !== 'undefined') return `GHS ${CAREER_PLANS.daily.price} per day, GHS ${CAREER_PLANS.weekly.price} per week or GHS ${CAREER_PLANS.monthly.price} per month`;
          } catch (e) {}
          return 'the daily, weekly or monthly price shown before you pay';
        }
        function legalTokenPacksText(){
          try {
            const P = (typeof PAY_PACKS !== 'undefined' && PAY_PACKS.length) ? PAY_PACKS : null;
            if (P) {
              const a = P[0], b = P[P.length - 1];
              return `packs from ${a.tokens} tokens for GHS ${a.price} up to ${b.tokens.toLocaleString('en-US')} tokens for GHS ${b.price}`;
            }
          } catch (e) {}
          return 'packs whose size and price are shown before you pay';
        }
        function legalTermsSections(){
          const sharePct = (typeof PAID_SELLER_SHARE_PCT !== 'undefined') ? PAID_SELLER_SHARE_PCT : 20;
          const schedule = (typeof PAID_SELLER_SCHEDULE_TEXT !== 'undefined') ? PAID_SELLER_SCHEDULE_TEXT : 'The withdrawal schedule is shown in the app when you apply to sell.';
          const minWd = (typeof PAID_SELLER_MIN_WITHDRAWAL !== 'undefined') ? PAID_SELLER_MIN_WITHDRAWAL : 'the minimum shown in the app';
          const approvalHrs = (typeof PAID_SELLER_APPROVAL_HOURS !== 'undefined') ? PAID_SELLER_APPROVAL_HOURS : 72;
          const E = LEGAL_SUPPORT_EMAIL;
          return [
            ['1. Introduction and Acceptance', [
              `Welcome to Stittch. These Terms of Service (the "Terms") are an agreement between you and Stittch ("Stittch", "we", "us"). By creating an account or using the Stittch app or website (the "Service"), you agree to these Terms and to our Privacy Policy. If you do not agree, please do not use the Service.`,
              `Stittch is a community, study and career platform for students. It includes spaces and courses, study notes, flashcards, quizzes and exams, a feed with short-lived "glimpses" (stories), messaging, voice and video calls, an AI study assistant called Stittch Bot, Stittch Tutor (a study workspace that answers from your own sources and draws diagrams), an Opportunities and Career Space for internships, courses and jobs, and paid features such as tokens, rewards and Stittch Pro, described in section 7.`
            ]],
            ['2. Eligibility', [
              `To use Stittch you must be at least 16 years old, provide accurate information when you sign up, have a working email address, and not have been previously suspended or removed from the Service. If you are under 18, you confirm that you have your parent or guardian's permission to use Stittch where the law requires it.`,
              `If you use Stittch on behalf of a school, business or organisation, you confirm that you have authority to accept these Terms for it.`
            ]],
            ['3. Your Account', [
              `You sign in with a one-time code sent to your email, or with Google. Stittch does not use passwords, so keeping your email account and your device secure is how you keep your Stittch account secure. You are responsible for everything that happens under your account.`,
              `Use one account per person. Do not create accounts to get around limits, bans or verification, and do not use bots or automated tools to create accounts or use the Service. Tell us straight away at ${E} if you think someone else has accessed your account.`
            ]],
            ['4. Community Content and Conduct', [
              `You can post content, join spaces, share quiz scores, post glimpses (visible to your network for 24 hours), message other users and start voice or video calls. You keep ownership of what you post. You give Stittch a non-exclusive, worldwide, royalty-free licence to host, store, display and deliver it to the people you choose to share it with, for as long as it is on the Service, solely so that we can run and improve the Service.`,
              `You must only share content that you have the right to share. You must not: post content that is illegal, hateful, sexually explicit, threatening, harassing or that exploits or endangers anyone, especially children; bully, stalk, impersonate or mislead other users; share other people's private information without permission; spam or run scams; use bots to abuse messaging, calling or AI features; attempt to hack, probe, reverse-engineer or disrupt the Service; or resell or redistribute content from the Service without permission.`,
              `You can report posts, glimpses, messages, spaces, courses and opportunities from the three-dot menu or the item's page. We may review reports and remove content, restrict features or suspend accounts to keep Stittch safe. We may also act on content that is reported by others or that we find ourselves.`,
              `Voice and video calls connect directly between users (peer-to-peer). We do not record call content. Glimpses are removed automatically after 24 hours, but we cannot control copies or screenshots made by other users before then.`
            ]],
            ['5. Uploaded Documents and AI-Generated Content', [
              `You can upload documents (such as PDFs and Word files) so that Stittch can extract text and generate study material such as notes, summaries, flashcards and practice questions, and so that Stittch Bot and Stittch Tutor can answer questions about them and draw diagrams from them. By uploading a document you confirm that you have the right to use it, and you give us a limited licence to process it only to provide your study content and Stittch Bot answers.`,
              `AI-generated content can be wrong, incomplete or out of date. It is a study aid, not professional, legal, medical or academic advice. Always check it against your original materials. You are responsible for following your school's rules on AI use and academic integrity, and we are not responsible for academic results that depend on AI-generated content.`,
              `Stittch Tutor can draw diagrams (such as trees, cycles and comparisons) from your sources or from a description you type. Diagrams are drawn by the app from AI-generated outlines, so they can contain mistakes or leave things out. Check them against your original materials before you rely on them or share them. Diagrams you save are kept on your own device, and you can download them as a picture, PDF or SVG.`,
              `To keep your practice pool useful, Stittch checks each upload against your other uploaded resources and rejects a file if it detects duplicate content, including the same document uploaded again under a different name or file type. Rejected duplicates are not processed.`
            ]],
            ['6. Spaces, Courses and Opportunities', [
              `Spaces, courses, internships, jobs and other opportunities on Stittch are posted by teachers, creators, organisations and other users, not by Stittch. We do not guarantee that any listing is accurate, safe, lawful or will lead to a place, job or result, and listing something on Stittch is not an endorsement.`,
              `Do your own checks before you apply, share personal documents or pay anyone. Stittch will never ask you for your sign-in code. Report any listing that looks like a scam, asks for unfair payments, or asks for sensitive information that it does not need.`,
              `Anyone who wants to post opportunities or sell content must apply and be approved first. We may ask for identity and business verification, and we may refuse, pause or remove anyone's posting rights at any time.`
            ]],
            ['7. Payments, Subscriptions and Refunds', [
              `<strong>Paid spaces and courses.</strong> Approved creators can sell paid spaces and courses on Stittch. The creator sets the price and it is shown to you before you pay. Payments are processed by Paystack, so Stittch does not store your card or mobile money details. Stittch keeps ${sharePct}% of every sale and the creator receives the remaining ${100 - sharePct}%. Card and mobile money processing fees come out of Stittch's share, so the price you see is the price you pay.`,
              `<strong>Tokens.</strong> Tokens are in-app credit that you buy with a one-off payment in Ghana cedis (GHS) through Paystack, in ${legalTokenPacksText()}. Bigger packs cost less per token, and the price is shown before you pay. Tokens are added to your balance once Paystack confirms your payment, and your balance and purchase history are shown under Subscriptions &amp; Payments. Purchased tokens do not expire. You can spend tokens on the Stittch features that use them, and the app shows you what a feature costs before you use it. Tokens are not money: they cannot be withdrawn, exchanged for cash or sold, and they only have value inside Stittch.`,
              `<strong>Rewards, coupons and token codes.</strong> You can earn token coupons by completing tasks and special rewards, and you may receive token codes from giveaways and events. Each coupon shows how many tokens it is worth and, where it has one, the date it expires. You redeem a coupon by tapping it, after which its tokens are added to your balance, and an expired or already used coupon cannot be redeemed. A token code can be used once. Coupons and codes have no cash value and cannot be sold, swapped or transferred. We may cancel coupons, codes or tokens that were obtained by cheating, abuse, multiple accounts, a technical fault or a mistake, and we may change or end tasks and rewards at any time without affecting tokens you have already received.`,
              `<strong>Stittch Pro.</strong> Stittch Pro is the paid plan for Practice, Challenge Arena and Stittch Tutor. It costs GHS ${(typeof PRO_PLANS !== 'undefined') ? PRO_PLANS.daily.price : 5} per day, GHS ${(typeof PRO_PLANS !== 'undefined') ? PRO_PLANS.weekly.price : 20} per week, GHS ${(typeof PRO_PLANS !== 'undefined') ? PRO_PLANS.monthly.price : 50} per month or GHS ${(typeof PRO_PLANS !== 'undefined' && PRO_PLANS.yearly) ? PRO_PLANS.yearly.price : 450} per year, paid in advance for that period, in Ghana cedis. Free accounts get a small weekly allowance of mock tests, AI-marked written answers and Challenge Arena games, and a small monthly allowance of uploads turned into questions. Stittch Tutor has the same daily, weekly and monthly caps as Stittch Bot (30 a day, 150 a week, 500 a month). Stittch Pro gives you about ten times more of all of these, with a daily safety limit. You can cancel at any time from Settings, under Subscription, and keep access until the end of the period you paid for. A plan does not renew by itself: when it ends it only continues if you choose to pay again, and time you have already paid for is never lost if you renew early. Stittch Bot and all other features stay free. Prices may change, but a change never applies to a period you have already paid for.`,
              `<strong>Creators.</strong> ${schedule} Withdrawals can also be held while a report about your space is open. The minimum withdrawal is ${minWd}. Each withdrawal is reviewed by a Stittch admin, usually within ${approvalHrs} hours, and is paid to a mobile money or bank account in your own name. Stittch may pause a space, hold payouts or suspend a creator while a report is reviewed, and may refund students from a creator's earnings. If a refund is paid after you have already withdrawn the money, the amount is taken from your future earnings. You are responsible for any taxes that apply to what you earn.`,
              `<strong>Refunds.</strong> You can report any space or course from its page. Stittch admins decide refunds case by case, taking into account the report, how much of the space or course was used, and the reason. To ask for a refund, email ${E} with your payment reference from Profile, then Receipts, or from the History tab under Subscriptions &amp; Payments. If a token payment goes through but the tokens do not appear in your balance, email us with the Paystack reference and we will add them or refund you. Tokens that have already been added to your balance and spent are not refunded, except where the law says otherwise. Nothing in these Terms limits any refund right that the law gives you.`,
              `Stittch admins can see who bought which space, how much was paid and each creator's earnings, so that they can review reports and approve withdrawals. Every admin action on payments is logged.`
            ]],
            ['8. Acceptable Use', [
              `You agree to use Stittch only for lawful purposes. In addition to section 4, you must not use the Service to break any law, infringe anyone's intellectual property, cheat in exams or assessments, collect other users' data, or interfere with how the Service, its security features or its payment systems work.`
            ]],
            ['9. Privacy and Your Data', [
              `Our Privacy Policy explains what we collect, why, who we share it with and your rights. We do not sell your personal data. You can ask for your account and data to be deleted at any time from the Profile page or by emailing ${E}.`
            ]],
            ['10. Intellectual Property', [
              `The Stittch name, logo, design, software and the content we create are owned by Stittch and protected by law. You may not copy, modify, distribute or reverse-engineer any part of the Service without our written permission. Content that you or other users post belongs to them, subject to the licence in section 4.`,
              `If you believe content on Stittch infringes your copyright or other rights, email ${E} with enough detail for us to find it, and we will review it and remove it where appropriate.`
            ]],
            ['11. Suspension and Termination', [
              `You can delete your account at any time from the Profile page. This permanently removes your notes, exam history, messages and other content, except records we must keep by law (for example payment records, see the Privacy Policy).`,
              `We may suspend or terminate your account, with or without notice, if you break these Terms, put others at risk, or if we are required to by law. Where we can, we will tell you why. If we terminate your account for breaking these Terms, you may lose access to paid courses, any unused subscription time and any unspent tokens, coupons and codes without a refund, except where the law says otherwise.`
            ]],
            ['12. Disclaimers and Limitation of Liability', [
              `The Service is provided "as is" and "as available". We work hard to keep it running but we do not promise that it will always be available, error-free or secure, or that any content, listing or AI output is accurate.`,
              `To the fullest extent permitted by Ghanaian law, Stittch is not liable for indirect or consequential loss, loss of data or exam content, academic or career outcomes, content or conduct of other users or third parties, or service interruptions. Our total liability to you for any claim is limited to the amount you paid Stittch in the 30 days before the claim. Nothing in these Terms excludes or limits liability that cannot be excluded or limited by law.`
            ]],
            ['13. Governing Law and Disputes', [
              `These Terms are governed by the laws of the Republic of Ghana. If you have a problem, please contact us first at ${E} so we can try to sort it out. If we cannot, the courts of Ghana will have jurisdiction, unless the law gives you the right to go elsewhere.`
            ]],
            ['14. Changes to These Terms', [
              `We may update these Terms from time to time, for example when we add features or change how payments work. We will update the "Last Updated" date and, for important changes, tell you in the app or by email. If you keep using Stittch after changes take effect, you accept the updated Terms. If you do not agree, you can stop using Stittch and delete your account.`
            ]],
            ['15. Contact Us', [
              `Questions about these Terms? Email ${E}. We aim to reply within 2 business days.`
            ]]
          ];
        }
        function legalPrivacySections(){
          const E = LEGAL_SUPPORT_EMAIL;
          return [
            ['1. Who We Are and What This Policy Covers', [
              `Stittch ("we", "us", "our") is a community, study and career platform for students. This policy explains what personal data we collect when you use the Stittch app or website, how we use and protect it, who we share it with, and the choices and rights you have. We handle personal data in line with the Ghana Data Protection Act, 2012 (Act 843) and other data protection laws that apply to us. For anything in this policy, contact us at ${E}.`
            ]],
            ['2. Data We Collect', [
              `<strong>Account and profile:</strong> your name, username, email address, profile photo, bio, pronouns, school or department, and your settings. If you sign in with Google, we receive your Google account email and basic profile details. Stittch does not use passwords.`,
              `<strong>Content you create:</strong> notes, flashcards, quiz and exam results, posts, glimpses, comments, messages, space activity, the questions you ask Stittch Bot and Stittch Tutor, and the diagrams and summaries you save in Stittch Tutor (these are kept on your device).`,
              `<strong>Documents you upload:</strong> study documents (such as PDFs and Word files), and CVs or resumes if you use "Match with CV/Resume" in Career Space.`,
              `<strong>Payments:</strong> if you buy or sell a paid space or course, or buy a token pack or a Stittch Pro plan, we keep a record of the payment (who paid, who was paid, amount, date and payment reference). Creators also give us a payout account (mobile money or bank) and its account name. Paystack handles card and mobile money details; Stittch does not store them.`,
              `<strong>Tokens and rewards:</strong> your token balance, the token packs you buy, the coupons you earn and redeem, the token codes you enter, the tasks and rewards you complete or claim, and the history and receipts of these.`,
              `<strong>Verification (only if you apply to post or sell):</strong> your role and business details, ID document, proof of residence, business documents and a live selfie, together with the results of automated ID, liveness and face-match checks run by our verification provider, Smile ID.`,
              `<strong>Calls and notifications:</strong> call metadata such as who called whom, when and for how long (never the content of the call), and a push notification token if you turn on notifications.`,
              `<strong>Usage and device data:</strong> the features you use, pages or screens you view, app errors, device and browser type, and approximate time and activity information. We do not collect your precise location.`
            ]],
            ['3. How We Use Your Data', [
              `We use your data to: create and secure your account; run Stittch and its features, including generating study content, Stittch Bot and Stittch Tutor answers and diagrams; connect you with fellow members, spaces, courses and opportunities; process payments, subscriptions, token purchases, refunds and payouts; keep your token balance, coupons and rewards accurate and stop them being abused; verify people who want to post or sell, and prevent fraud and abuse; moderate content and keep the community safe; send you notifications and service messages; understand how Stittch is used so we can fix problems and improve it; and meet our legal duties.`,
              `Under Act 843 we rely on: your consent (for example, for notifications or when you submit verification documents); the need to provide the Service you asked for; our legitimate interests in running, securing and improving Stittch; and legal obligations. Where we rely on consent, you can withdraw it at any time.`
            ]],
            ['4. AI Features', [
              `Stittch uses third-party AI services to generate exam questions, summaries, flashcards and notes from your documents, to power Stittch Bot and Stittch Tutor (including the diagrams it draws), to mark your written practice answers, and, if CV matching is switched on again, to match your CV with opportunities. When you use these features, the relevant text, documents and prompts are sent to the AI provider to produce your result. They are used to provide your result and are not used by us to train AI models. Please do not upload or type in information that you do not want processed this way, such as other people's sensitive details.`
            ]],
            ['5. Who We Share Data With', [
              `We do not sell your personal data and we do not use it for advertising. We share it only as follows:`,
              `<strong>Other users:</strong> what you choose to share, such as your profile, posts, glimpses, messages, space activity and course enrolment, with the audience that you or the feature intends.`,
              `<strong>Service providers (processors)</strong> who help us run Stittch, only for the purposes described here: Supabase (database, sign-in, file storage and real-time messaging); Paystack (payments, including token purchases); Smile ID (ID, liveness and face-match checks for people who apply to post or sell); PostHog (product analytics); Sentry (error and performance monitoring); Formspree (the support, feedback and application forms you choose to send us); our AI provider (study content, Stittch Bot and CV matching); Google (if you choose Google sign-in); and push notification services provided by your device's platform.`,
              `<strong>Stittch administrators</strong> can see the information needed for moderation, safety, verification, refunds and payouts, under access controls, and their actions on payments are logged.`,
              `<strong>Legal and safety:</strong> we may disclose data if the law requires it, to respond to valid requests from authorities, or to protect people's safety and our rights. If Stittch is ever sold or merged, your data may transfer to the new owner, who must honour this policy.`
            ]],
            ['6. International Transfers', [
              `Our providers may store or process data in countries outside Ghana, including in Europe and the United States. When this happens we take steps to make sure your data is still protected, for example by using providers with appropriate security and contractual safeguards.`
            ]],
            ['7. Glimpses and Temporary Content', [
              `Glimpses are visible to your network for 24 hours and are then removed automatically. Screenshots or copies made by other users before they expire are outside our control.`
            ]],
            ['8. How Long We Keep Your Data', [
              `We keep your data for as long as your account is active and as needed to provide the Service. Uploaded documents are processed to create your study content and are not kept longer than needed for that purpose. Verification documents are kept only as long as needed to review your application, keep the platform safe and meet legal duties.`,
              `When you delete your account, we delete your profile, content, uploaded documents and messages. We may keep limited records where the law or our legitimate interests require it, for example payment, token purchase and payout records for accounting and fraud prevention, and anonymised or aggregated data. Deleted data may remain in secure backups for a short period until they are overwritten.`
            ]],
            ['9. Security', [
              `Your data is stored with Supabase using encryption in transit and at rest. We limit who can access personal data, and we log administrator actions on payments. No system is completely secure, so we cannot guarantee absolute security. If a breach affects your personal data, we will tell you and the authorities where the law requires it. Keep your email account secure, since it is how you sign in.`
            ]],
            ['10. Your Rights', [
              `Under Act 843 you have the right to: know what data we hold about you and get a copy; have inaccurate data corrected; have your data deleted; object to or restrict certain processing; and withdraw consent you have given. You can see and edit most of your data in the app, delete your account from the Profile page, or contact us at ${E} for anything else. We aim to respond within 30 days.`,
              `If you are not happy with how we handle your data, please contact us first. You also have the right to complain to the Data Protection Commission of Ghana.`
            ]],
            ['11. Children', [
              `Stittch is for people aged 16 and over. We do not knowingly collect data from anyone younger. If you think a child under 16 has an account, email ${E} and we will delete it.`
            ]],
            ['12. Cookies, Local Storage and Analytics', [
              `We use your browser or device storage to keep you signed in and to remember your settings. We use PostHog for product analytics. It stores an identifier in your browser or device storage and records events such as sign-ins, payments and feature use. It does not use autocapture, identifies you only by an internal account ID (not your name or email), and masks inputs. Session replay is blocked on sensitive screens such as chat, calls, ID verification, payouts, CV and career pages, enrolment forms, settings and sign-in. We respect your browser's Do Not Track setting. We do not use advertising or cross-site tracking cookies.`,
              `We use Sentry to find and fix errors and slow pages. It receives details of the error or slow page, such as the page where it happened and your device and browser type, and it samples only a share of page loads for performance. The app also loads fonts and code libraries from content delivery networks such as Google Fonts, cdnjs and jsDelivr, which can see your IP address when your device fetches them.`
            ]],
            ['13. Changes to This Policy', [
              `We may update this policy from time to time. We will change the "Last Updated" date and, for important changes, tell you in the app or by email. If you keep using Stittch after a change, you accept the updated policy.`
            ]],
            ['14. Contact Us', [
              `For privacy questions or to use your rights, email ${E}. We aim to reply within 2 business days.`
            ]]
          ];
        }
        // variant 'app' = in-app Tailwind styling; 'plain' = pre-login modals (inline styles)
        function legalRenderHTML(sections, variant){
          const grad = 'background-image:linear-gradient(90deg, #1e90ff, #4169e1);-webkit-background-clip:text;background-clip:text;color:transparent;';
          return sections.map(sec => {
            const h = variant === 'app'
              ? `<h3 class="font-bold pt-1" style="${grad}">${sec[0]}</h3>`
              : `<h3 style="font-weight:700;padding-top:4px;${grad}">${sec[0]}</h3>`;
            return h + sec[1].map(p => `<p>${p}</p>`).join('');
          }).join('');
        }
        function legalDateLineHTML(variant){
          return variant === 'app'
            ? `<p class="text-xs text-gray-400">Last Updated: ${LEGAL_LAST_UPDATED} &middot; ${LEGAL_SUPPORT_EMAIL}</p>`
            : `<p style="font-size:11.5px;color:#9ca3af;">Last Updated: ${LEGAL_LAST_UPDATED} &middot; ${LEGAL_SUPPORT_EMAIL}</p>`;
        }
        function legalPageHTML(title, sections){
          return `
            <div class="flex-1 overflow-y-auto no-scrollbar">
            ${overlayHeader(title, '20px', "openOverlay('profileMenu')", null, { hideOnScroll:true, right: true, deskCrumb: [['Settings', "openOverlay('profileMenu')"], [title]] })}
            <div class="p-5">
              <div class="text-sm leading-relaxed text-gray-600 space-y-3 legal-app">
                ${legalDateLineHTML('app')}
                ${legalRenderHTML(sections, 'app')}
              </div>
            </div>
            </div>`;
        }
        function termsOfServiceHTML(){ return legalPageHTML('Terms of Service', legalTermsSections()); }
        function privacyPolicyHTML(){ return legalPageHTML('Privacy Policy', legalPrivacySections()); }

        const helpFAQData = [
          { category: 'Getting Started', items: [
            { id: 'gs-profile', q: 'How do I set up my profile?', a: 'Open Settings from your profile menu, then tap your photo or name to add a picture, bio, department, and pronouns. You can update any of this again at any time.' },
            { id: 'gs-free', q: 'Is Stittch free to use?', a: "Yes, Stittch is free to use. The one paid extra is Stittch Pro for Practice, Challenge Arena and Stittch Tutor (GHS 5 a day, GHS 20 a week or GHS 50 a month). Free accounts get 3 mock tests, 3 sets of AI-marked written answers and 2 Challenge Arena games every week, plus 3 uploads turned into questions every month. Stittch Pro gives you about ten times more. Every account gets 30 Stittch Bot prompts a day (up to 150 a week and 500 a month), and flashcards, notes and the rest of Stittch stay free. Some courses in the Opportunities tab are posted by outside creators who set their own price, and those payments are handled securely by Paystack." },
          ]},
          { category: 'Stittch Bot and Stittch Tutor', items: [
            { id: 'sb-help', q: 'What can Stittch Bot help me with?', a: "Stittch Bot can explain concepts, generate notes and flashcards from your uploaded documents, quiz you on a topic, and answer questions about your course material in plain language." },
            { id: 'sb-tutor', q: 'What is Stittch Tutor?', a: "Stittch Tutor is your study workspace. Add your own sources, then chat with it, make summaries, flashcards and practice quizzes, and ask it to draw diagrams from your material." },
            { id: 'sb-diagrams', q: 'How do I make a diagram?', a: "Open Stittch Tutor, tap Studio, then Diagrams, and describe what you want, for example \"the water cycle\" or \"types of rock\". You can also ask for one in the chat. It draws trees, cycles and comparisons, saves them under Saved, and lets you download them as a picture (PNG), PDF or SVG. Diagrams can contain mistakes, so check them against your notes." },
            { id: 'sb-docs', q: 'Can Stittch Bot use my uploaded documents?', a: "Yes. Once you upload a PDF or Word file, Stittch Bot can read its content and use it to generate summaries, flashcards, and practice questions, or to answer your questions directly from that document." },
          ]},
          { category: 'Feed & Stories', items: [
            { id: 'feed-post', q: 'How do I share a note or post?', a: 'Tap the + button on the Feed to create a post. You can attach notes, images, or quiz scores, and choose who sees it based on your account privacy setting.' },
            { id: 'feed-report', q: 'How do I report inappropriate content?', a: "Tap the three-dot menu on any post, story, or message and choose Report. Our team reviews every report and takes action on content that breaks our Terms of Service." },
          ]},
          { category: 'Spaces & Messaging', items: [
            { id: 'class-join', q: 'How do I join or create a space?', a: "Go to the Workspace tab and tap Join Space to enter a space code from your moderator, or Create Space if you're setting one up yourself." },
            { id: 'msg-calls', q: 'Are voice and video calls private?', a: 'Calls connect directly between users (peer-to-peer) and are never recorded or stored on our servers.' },
          ]},
          { category: 'Practice Tests & Past Papers', items: [
            { id: 'pt-source', q: 'Where do past questions come from?', a: 'Past papers are sourced from real exams and contributed by teachers and students on Stittch, then organized by course and topic.' },
            { id: 'pt-progress', q: 'Can I track my practice progress?', a: 'Yes, your scores and streaks are saved automatically and shown on your Analytics page, so you can see how you\'re improving over time.' },
          ]},
        ];
        let helpFAQOpenIds = new Set();
        let helpSearchText = '', helpCategory = 'All';
        // ---- Help center ----
        function helpFlatFAQ(){
          const out = [];
          helpFAQData.forEach(sec => sec.items.forEach(it => out.push(Object.assign({ category: sec.category }, it))));
          return out;
        }
        function helpVisibleItems(){
          const q = helpSearchText.trim().toLowerCase();
          let items = helpFlatFAQ();
          if (helpCategory !== 'All') items = items.filter(i => i.category === helpCategory);
          if (q) {
            const words = q.split(/\s+/).filter(Boolean);
            items = items.filter(i => { const hay = (i.q + ' ' + i.a + ' ' + i.category).toLowerCase(); return words.every(w => hay.includes(w)); });
          }
          return items;
        }
        function toggleHelpFAQ(id){
          if (helpFAQOpenIds.has(id)) helpFAQOpenIds.delete(id); else helpFAQOpenIds.add(id);
          renderHelpResults();
        }
        function helpFAQRow(item){
          const open = helpFAQOpenIds.has(item.id);
          return `<div class="sp-faq-item op-faq${open ? ' open' : ''}">
              <button onclick="toggleHelpFAQ('${item.id}')" class="op-prow"><span class="tx"><b>${escapeHtml(item.q)}</b></span><span class="op-chev">${typeof opIcon === 'function' ? opIcon('chev') : ''}</span></button>
              ${open ? `<div class="op-body op-faq-a">${escapeHtml(item.a)}</div>` : ''}
            </div>`;
        }
        function helpResultsHTML(){
          const items = helpVisibleItems();
          const searching = !!helpSearchText.trim();
          if (!items.length) {
            return `<div class="op-empty">No answers for "${escapeHtml(helpSearchText.trim())}". Try other words, or <button class="op-link" style="padding:0;" onclick="openOverlayFrom('helpCenter','contactUs')">ask us directly</button>. A real person will reply.</div>`;
          }
          const head = searching ? `${items.length} ${items.length === 1 ? 'answer' : 'answers'}` : (helpCategory === 'All' ? 'Popular questions' : helpCategory);
          return `<div class="op-sec">${escapeHtml(head)}</div><div>${items.map(helpFAQRow).join('')}</div>`;
        }
        function renderHelpResults(){
          const el = document.getElementById('help-results');
          if (el) el.innerHTML = helpResultsHTML();
        }
        function setHelpSearch(v){ helpSearchText = v || ''; renderHelpResults(); }
        function setHelpCategory(c){
          helpCategory = c;
          const ov = document.getElementById('overlay');
          if (!ov) return;
          const scroller = ov.querySelector('.overflow-y-auto');
          const top = scroller ? scroller.scrollTop : 0;
          ov.innerHTML = helpCenterHTML();
          const s2 = ov.querySelector('.overflow-y-auto');
          if (s2) s2.scrollTop = top;
        }
        function helpCenterHTML(){
          const cats = ['All'].concat(helpFAQData.map(s => s.category));
          return `
            <div class="flex-1 overflow-y-auto no-scrollbar">
            ${overlayHeader('Help Center', '20px', "openOverlay('profileMenu')", null, { hideOnScroll:true, center: true, deskCrumb: [['Settings', "openOverlay('profileMenu')"], ['Help Center']] })}
            <div class="px-5 op-pg op-sup" style="padding-bottom:50px;">
              <label class="op-search">${Icon('search','w-4 h-4')}<input type="search" value="${escapeHtml(helpSearchText)}" oninput="setHelpSearch(this.value)" placeholder="Search help, e.g. payment, calls, profile" autocomplete="off"></label>
              <div class="cxq-card op-card"><div class="top"><span class="tx"><b>Need a person?</b><small>A real person replies, usually within 24 hours</small></span></div>
                <div class="op-acts"><button class="act" onclick="openOverlayFrom('helpCenter','contactUs')">Contact support</button><button class="act" onclick="openOverlayFrom('helpCenter','reportIssue')">Report an issue</button></div></div>
              <div class="op-pills" style="margin:14px 0 2px;">${cats.map(c => `<button onclick="setHelpCategory(this.dataset.c)" data-c="${escapeHtml(c)}" class="op-pill op-tab${helpCategory === c ? ' on' : ''}">${escapeHtml(c)}</button>`).join('')}</div>
              <div id="help-results">${helpResultsHTML()}</div>
            </div>
            </div>`;
        }

        // ---- Forms: everything we collect goes through Formspree. Never opens the user's email app. ----
        const FORM_SEND_FAIL_MSG = "We couldn't send that just now. Please check your connection and try again. Nothing was lost, your answers are still here.";
        async function sendToFormspree(fields){
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), 20000);
          try {
            const clean = {};
            Object.keys(fields).forEach(k => { if (fields[k] !== undefined && fields[k] !== null && fields[k] !== '') clean[k] = fields[k]; });
            clean._gotcha = '';   // Formspree spam honeypot: real users leave it empty
            const res = await fetch(`https://formspree.io/f/${FORMSPREE_FORM_ID}`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
              body: JSON.stringify(clean),
              signal: ctrl.signal
            });
            if (!res.ok) {
              let detail = '';
              try { const j = await res.json(); detail = (j && j.errors && j.errors.map(e => e.message).join('; ')) || j.error || ''; } catch (e) {}
              throw new Error('Formspree ' + res.status + (detail ? ': ' + detail : ''));
            }
            return { ok: true };
          } catch (err) {
            return { ok: false, error: err };
          } finally {
            clearTimeout(timer);
          }
        }
        function setFormBusy(btnId, busy, idleLabel){
          const b = document.getElementById(btnId);
          if (!b) return;
          b.disabled = !!busy;
          b.style.opacity = busy ? '0.7' : '';
          b.style.pointerEvents = busy ? 'none' : '';
          b.textContent = busy ? 'Sending…' : idleLabel;
        }
        let contactFormSending = false, issueFormSending = false;
        const EMAIL_LOOKS_OK = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

        // ---- Shared bits for the support forms ----
        const SUPPORT_VERSION = (function(){ try { const m = /[?&]v=(\w+)/.exec((document.querySelector('script[src*="core.js"]') || {}).src || ''); return m ? m[1] : ''; } catch (e) { return ''; } })();
        function supportRef(){
          const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
          let r = '';
          for (let i = 0; i < 4; i++) r += abc[Math.floor(Math.random() * abc.length)];
          return 'STC-' + r;
        }
        function supportDeviceInfo(){
          try { return `${navigator.userAgent} | ${window.innerWidth}x${window.innerHeight} | app ${SUPPORT_VERSION || 'n/a'}`; } catch (e) { return ''; }
        }
        function supportMyName(){ return ((typeof profileData !== 'undefined' && profileData && profileData.name) || '').trim(); }
        function supportMyEmail(){ return ((typeof currentUserEmail !== 'undefined' && currentUserEmail) || '').trim(); }
        function supportHeaderBack(){ return "overlayGoBack()"; }
        function supportSentHTML(title, sub, ref){
          return `
            <div class="flex-1 flex flex-col overflow-hidden relative">
            <div class="flex-1 overflow-y-auto no-scrollbar">
            ${overlayHeader(title, '20px', "openOverlay('profileMenu')", null, { hideOnScroll:true, center: true, deskCrumb: [['Settings', "openOverlay('profileMenu')"], [title]] })}
            <div class="px-5 op-pg op-sup" style="padding-bottom:120px;">
              <div class="op-title" style="text-align:center;margin-top:26px;">Thanks, we have it</div>
              <div class="op-sub" style="text-align:center;margin:6px 0 6px;">${sub}</div>
              <div class="cxq-card op-card"><div class="top"><span class="tx"><b>Reference ${ref}</b><small>Quote this if you write to us again</small></span></div>
                <div class="row"><div class="cell"><b>24 hrs</b><span>Usual reply</span></div><div class="cell"><b>Email</b><span>How we reply</span></div><div class="cell"><b>1 of 3</b><span>Received</span></div></div>
                <div class="op-acts"><button class="act" onclick="try{navigator.clipboard.writeText('${ref}');if(typeof showToast==='function')showToast('Reference copied')}catch(e){}">Copy reference</button></div></div>
              <div class="op-sec">What happens next</div>
              <div class="op-prow"><span class="tx"><b>We review it</b><small>Usually within 24 hours</small></span><span class="op-st">Now</span></div>
              <div class="op-prow"><span class="tx"><b>We reply by email</b><small>If you left an address</small></span><span class="op-st gry">Next</span></div>
              <div class="op-prow"><span class="tx"><b>You see the fix</b><small>We note it in the app update</small></span><span class="op-st gry">Later</span></div>
            </div>
            </div>
            <div class="op-foot"><button onclick="openOverlay('helpCenter')" class="op-btn">Back to Help Center</button></div>
            </div>`;
        }
        let supportSent = null;

        // ---- Contact support ----
        const contactTopics = ['Account', 'Payments', 'Courses', 'Technical', 'Other'];
        let contactFormDraft = { topic: 'Account', name: '', email: '', message: '' };
        function resetContactFormDraft(){ contactFormDraft = { topic: 'Account', name: supportMyName(), email: supportMyEmail(), message: '' }; supportSent = null; }
        function updateContactField(field, value){
          contactFormDraft[field] = value;
          if (field === 'message') { const c = document.getElementById('contact-count'); if (c) c.textContent = value.length + ' / 1000'; }
        }
        function setContactTopic(t){
          contactFormDraft.topic = t;
          document.querySelectorAll('#contact-topics .sp-chip').forEach(b => b.classList.toggle('on', b.dataset.t === t));
        }
        async function submitContactForm(){
          if (contactFormSending) return;
          const d = contactFormDraft;
          if (!d.name.trim() || !d.email.trim() || !d.message.trim()) {
            openAppAlertModal('Please fill in your name, email, and message.');
            return;
          }
          if (!EMAIL_LOOKS_OK.test(d.email.trim())) {
            openAppAlertModal('That email address does not look right. Please check it so we can reply to you.');
            return;
          }
          contactFormSending = true;
          setFormBusy('contact-send-btn', true, 'Send message');
          const ref = supportRef();
          const r = await sendToFormspree({
            _subject: `Stittch - Contact Us [${ref}] ${d.topic}: ` + d.name.trim(),
            form: 'Contact Us',
            reference: ref,
            topic: d.topic,
            name: d.name.trim(),
            email: d.email.trim(),
            message: d.message.trim(),
            _replyto: d.email.trim(),
            appVersion: SUPPORT_VERSION || undefined,
            userId: (typeof currentUserId !== 'undefined' && currentUserId) || undefined
          });
          contactFormSending = false;
          if (!r.ok) {
            console.error('Contact form send failed:', r.error);
            window.reportError && window.reportError(r.error, { form: 'contact-us' });
            setFormBusy('contact-send-btn', false, 'Send message');
            openAppAlertModal(FORM_SEND_FAIL_MSG, 'Message not sent');
            return;   // keep the draft so nothing has to be retyped
          }
          const email = d.email.trim();
          resetContactFormDraft();
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = supportSentHTML('Message sent', `We will reply to ${escapeHtml(email)}.`, ref);
        }
        function contactUsHTML(){
          const d = contactFormDraft;
          return `
            <div class="flex-1 flex flex-col overflow-hidden relative">
            <div class="flex-1 overflow-y-auto no-scrollbar">
            ${overlayHeader('Contact support', '20px', null, null, { hideOnScroll:true, center: true, deskCrumb: [['Settings', "openOverlay('profileMenu')"], ['Contact us']] })}
            <div class="px-5 op-pg op-sup" style="padding-bottom:120px;">
              <div class="cxq-card op-card"><div class="top"><span class="tx"><b>support.stitch.io@gmail.com</b><small>We usually reply within 24 hours</small></span></div></div>
              <label class="op-flab">What is it about?</label>
              <div class="op-pills" id="contact-topics" style="margin:0;">${contactTopics.map(t => `<button onclick="setContactTopic(this.dataset.t)" data-t="${t}" class="op-pill op-tab sp-chip${d.topic === t ? ' on' : ''}">${t}</button>`).join('')}</div>
              <label class="op-flab">Name</label>
              <input type="text" value="${escapeHtml(d.name)}" oninput="updateContactField('name', this.value)" placeholder="Your name" class="op-in bg-transparent" autocomplete="name">
              <label class="op-flab">Email for our reply</label>
              <input type="email" value="${escapeHtml(d.email)}" oninput="updateContactField('email', this.value)" placeholder="your@email.com" class="op-in bg-transparent" autocomplete="email">
              <label class="op-flab">Message</label>
              <textarea oninput="updateContactField('message', this.value)" placeholder="Tell us what you need help with..." rows="6" maxlength="1000" class="op-in bg-transparent" style="resize:none;">${escapeHtml(d.message)}</textarea>
              <div class="op-sub" id="contact-count" style="text-align:right;margin-top:4px;">${d.message.length} / 1000</div>
              <div class="op-prow" style="border-bottom:0;"><span class="op-ric">${Icon('lock','w-5 h-5')}</span><span class="tx"><b>Account ID and app version attached</b><small>So we find your account faster. Nothing else.</small></span></div>
            </div>
            </div>
            <div class="op-foot"><button id="contact-send-btn" onclick="submitContactForm()" class="op-btn">Send message</button></div>
            </div>`;
        }

        // ---- Report an issue ----
        const reportIssueTypes = [
          { id: 'bug', icon: 'alertTriangle', ico: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>', label: 'Bug / Something Broken', title: 'Something broken', sub: 'Bugs and crashes' },
          { id: 'safety', icon: 'shield', ico: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>', label: 'Safety Concern', title: 'Safety concern', sub: 'A person or situation' },
          { id: 'content', icon: 'block', ico: '<path d="M5 21V4h11l-2 4 2 4H5"/>', label: 'Inappropriate Content', title: 'Inappropriate content', sub: 'Posts, messages' },
          { id: 'feature', icon: 'rocket', ico: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.5.4.5 1 .5 1.1h6c0-.1 0-.7.5-1.1A6 6 0 0 0 12 3z"/>', label: 'Feature Request', title: 'Idea', sub: 'Feature request' },
        ];
        const reportAreas = ['Chat', 'Calls', 'Courses', 'Feed', 'Payments', 'Profile', 'Other'];
        let reportIssueDraft = { type: null, area: null, description: '', email: '', device: true };
        function resetReportIssueDraft(){ reportIssueDraft = { type: null, area: null, description: '', email: supportMyEmail(), device: true }; }
        function setReportIssueType(id){
          reportIssueDraft.type = id;
          document.querySelectorAll('#report-types .op-choice').forEach(b => b.classList.toggle('on', b.dataset.t === id));
        }
        function setReportArea(a){
          reportIssueDraft.area = reportIssueDraft.area === a ? null : a;
          document.querySelectorAll('#report-areas .sp-chip').forEach(b => b.classList.toggle('on', b.dataset.a === reportIssueDraft.area));
        }
        function toggleReportDevice(){
          reportIssueDraft.device = !reportIssueDraft.device;
          const sw = document.getElementById('report-device-sw');
          if (sw) { sw.classList.toggle('on', !!reportIssueDraft.device); try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {} }
        }
        function updateReportIssueField(field, value){ reportIssueDraft[field] = value; }
        async function submitIssueReport(){
          if (issueFormSending) return;
          const d = reportIssueDraft;
          if (!d.type) { openAppAlertModal('Please choose what type of issue this is.'); return; }
          if (!d.description.trim()) { openAppAlertModal('Please describe the issue.'); return; }
          if (d.email.trim() && !EMAIL_LOOKS_OK.test(d.email.trim())) {
            openAppAlertModal('That email address does not look right. Fix it or leave it empty.');
            return;
          }
          const typeLabel = (reportIssueTypes.find(t => t.id === d.type) || {}).label || d.type;
          issueFormSending = true;
          setFormBusy('issue-send-btn', true, 'Submit report');
          const ref = supportRef();
          const r = await sendToFormspree({
            _subject: `Stittch - Report an Issue [${ref}]: ` + typeLabel,
            form: 'Report an Issue',
            reference: ref,
            issueType: typeLabel,
            area: d.area || undefined,
            description: d.description.trim(),
            email: d.email.trim() || undefined,
            _replyto: d.email.trim() || undefined,
            device: d.device ? supportDeviceInfo() : undefined,
            appVersion: SUPPORT_VERSION || undefined,
            userId: (typeof currentUserId !== 'undefined' && currentUserId) || undefined
          });
          issueFormSending = false;
          if (!r.ok) {
            console.error('Issue report send failed:', r.error);
            window.reportError && window.reportError(r.error, { form: 'report-issue', issueType: typeLabel });
            setFormBusy('issue-send-btn', false, 'Submit report');
            openAppAlertModal(FORM_SEND_FAIL_MSG, 'Report not sent');
            return;
          }
          const email = d.email.trim();
          resetReportIssueDraft();
          const ov = document.getElementById('overlay');
          if (ov) ov.innerHTML = supportSentHTML('Report sent', email ? `Our team will look into it and reply to ${escapeHtml(email)}.` : 'Our team will look into it.', ref);
        }
        function reportIssueHTML(){
          const d = reportIssueDraft;
          const svg = p => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
          return `
            <div class="flex-1 flex flex-col overflow-hidden relative">
            <div class="flex-1 overflow-y-auto no-scrollbar">
            ${overlayHeader('Report an issue', '20px', null, null, { hideOnScroll:true, center: true, deskCrumb: [['Settings', "openOverlay('profileMenu')"], ['Report an issue']] })}
            <div class="px-5 op-pg op-sup" style="padding-bottom:120px;">
              <label class="op-flab" style="margin-top:4px;">What kind of issue?</label>
              <div id="report-types">
                ${reportIssueTypes.map(t => `<button onclick="setReportIssueType(this.dataset.t)" data-t="${t.id}" class="op-prow op-choice${d.type === t.id ? ' on' : ''}"><span class="tx"><b>${t.title}</b><small>${t.sub}</small></span><span class="op-rd"></span></button>`).join('')}
              </div>
              <label class="op-flab">Where did it happen? (optional)</label>
              <div class="op-pills" id="report-areas" style="margin:0;">${reportAreas.map(a => `<button onclick="setReportArea(this.dataset.a)" data-a="${a}" class="op-pill op-tab sp-chip${d.area === a ? ' on' : ''}">${a}</button>`).join('')}</div>
              <label class="op-flab">What happened?</label>
              <textarea oninput="updateReportIssueField('description', this.value)" placeholder="What you did, what you expected, and what you saw instead..." rows="5" class="op-in bg-transparent" style="resize:none;">${escapeHtml(d.description)}</textarea>
              <label class="op-flab">Email for follow-up (optional)</label>
              <input type="email" value="${escapeHtml(d.email)}" oninput="updateReportIssueField('email', this.value)" placeholder="your@email.com" class="op-in bg-transparent" autocomplete="email">
              <div class="op-prow" style="border-bottom:0;margin-top:6px;"><span class="tx"><b>Include device details</b><small>Browser, screen size and app version</small></span><button type="button" id="report-device-sw" class="op-tg${d.device ? ' on' : ''}" onclick="toggleReportDevice()"><i></i></button></div>
            </div>
            </div>
            <div class="op-foot"><button id="issue-send-btn" onclick="submitIssueReport()" class="op-btn">Submit report</button></div>
            </div>`;
        }
