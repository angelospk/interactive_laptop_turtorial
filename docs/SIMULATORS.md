# Οι τέσσερις προσομοιωτές (Windows · macOS · Android · iPhone)

## Επιλογή οθόνης και ενεργειών

Το `phoneSurface` ελέγχει τη συσκευή μετά τη φόρτωση. Το `needsComputer` ξεχωρίζει τους προσομοιωτές υπολογιστή και τις κινήσεις με φυσικά πλήκτρα. Τα σύντομα παραδείγματα κινητού δεν δημιουργούν εγγραφή προόδου. Το `computerLessonNumber` χρησιμοποιεί σταθερά αναγνωριστικά μαθημάτων. Η αναζήτηση ελέγχεται για μοναδικό αποτέλεσμα σε κάθε αριθμό. Οι ασφαλείς δοκιμές σε κινητό κρατούν την πλοήγηση της προσομοίωσης σε δικό της χώρο, έξω από την περιοχή αφής του περιεχομένου.

Η προσομοίωση δηλώνει στο ενεργό στοιχείο `data-coach` με μία σύντομη οδηγία. Τα `data-coach-action` και `data-coach-clip` επιλέγουν κίνηση ή ειδική φράση. Ο βοηθός παρακολουθεί μόνο όταν είναι ανοιχτός, παραλείπει κρυφές και ανενεργές επιλογές και απομακρύνει την προηγούμενη ένδειξη. Τα `data-guide` παραμένουν σταθεροί στόχοι των οδηγών. Αποκατάσταση οθόνης μετά από παράλειψη δεν εκπέμπει συμβάν ολοκλήρωσης.

## Ρεαλιστικές δοκιμές χωρίς εξωτερικές ενέργειες

- Το `PhotosApp` ανοίγει μόνο τις εννέα τοπικές εικόνες της άσκησης. Στο Viber ο μαθητής ελέγχει την ομάδα και τη δοκιμαστική φωτογραφία πριν από την αποστολή. Η ακύρωση δεν δίνει αποτέλεσμα. Η εφαρμογή δεν διαβάζει τις φωτογραφίες της συσκευής.
- Στο Viber το `ViberApp` χειρίζεται συνομιλίες, ομάδες, αναζήτηση, πρόχειρα, φωνητική κλήση και βιντεοκλήση σε κινητό. Το `ViberDesktop` κρατά λίστα επαφών και συνομιλία, ενώ το `VideoCallApp` χειρίζεται κλήση, κάμερα και σίγαση. Το ακουστικό δεν ολοκληρώνει από μόνο του βιντεοκλήση.
- Στο email η απάντηση και η προώθηση ολοκληρώνονται με αποστολή στο κατάλληλο δοκιμαστικό πρόσωπο. Το `MailPracticeLesson` δείχνει την προβολή διευθύνσεων, ένα σύντομο κείμενο και έλεγχο πριν από τη δοκιμαστική αποστολή. Η πραγματική εφαρμογή μπορεί να στείλει αμέσως.
- Στο `AiPracticeLesson` το ChatGPT και το Gemini δίνουν έτοιμες τοπικές απαντήσεις που χρειάζονται έλεγχο. Το παράδειγμα υπαγόρευσης επιτρέπει διόρθωση πριν την αποστολή. Στο `AssistantApp` ο χρήστης επιλέγει φράση, ελέγχει τι κατάλαβε η Siri ή ο Βοηθός Google και επιβεβαιώνει. Δεν ανοίγει πραγματική κάμερα, εφαρμογή ή μικρόφωνο.

## Αρχές

1. **Το μάθημα ακούει μόνο σημασιολογικά events.** Ένα control είτε αλλάζει
   κατάσταση που φαίνεται αλλού (status bar, tray, dim της οθόνης), είτε εκπέμπει
   το event που περιμένει ο `checkGoalMatch` (`src/lib/lessons/goalHandlers.ts`),
   είτε εξηγεί inline (role=status) γιατί δεν κάνει τίποτα στην άσκηση. Δεν
   υπάρχουν «νεκρά» κουμπιά.
2. **Ένας ιδιοκτήτης state ανά προσομοίωση.**
   - Windows: το singleton `osState` (`src/lib/osState.svelte.ts`) — ο
     `DesktopLesson` καλεί `osState.reset()` στην εκκίνηση κάθε μαθήματος.
   - Mac: `new MacState()` ανά `MacSimLesson` (`src/lib/components/mac/macState.svelte.ts`).
   - Κινητά: `new PhoneState()` ανά `MobileSimLesson` (`src/lib/components/mobile/phoneState.svelte.ts`).
     Το ίδιο instance περνάει σε chrome (menu bar / status bar / Control Center)
     και σε apps (Settings), ώστε Wi-Fi κλειστό στο ένα μέρος = κλειστό παντού.
3. **Τα ονόματα των events και τα payloads είναι συμβόλαιο** με τα seeds και τα
   tests. Το redesign δεν άλλαξε κανένα. Νέα controls που ΔΕΝ αντιστοιχούν σε
   goal δεν εκπέμπουν events (ώστε να μη μετρηθούν ως «λάθος» χωρίς λόγο).
4. **Μέγεθος στόχου ≥ 44px** για όσα ζητούν τα μαθήματα (caption buttons
   Windows 48×44, φανάρια Mac με hit area 36px, πλήκτρα κινητού 60px).

## Windows 11 (`desktop-simulation`)

| Στοιχείο                                     | Τι κάνει                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | Event / state                                                          |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Ταπετσαρία (`Desktop.svelte`)                | CSS «Bloom», χωρίς δίκτυο. Dim από `osState.brightness`, θερμός τόνος από `osState.nightLight`. Κλικ στο κενό κλείνει το Start. Λουλούδι SVG (`Wallpaper.svelte`, θέματα `bloom`/`dark`/`sunset`). Τα χρώματα του chrome είναι οι μεταβλητές `--win-*`: ανοιχτά, ή σκούρα με το θέμα `dark` ή με `osState.darkMode`. Δεξί κλικ → μεγάλα/μεσαία εικονίδια, «Ρυθμίσεις οθόνης» (`open-display-settings`).                                                                                                                                                                                                                                                        | —                                                                      |
| Εικονίδια επιφάνειας (`DesktopIcons.svelte`) | «Αυτός ο υπολογιστής» (ανοίγει Εξερεύνηση), «Κάδος» (εξηγεί), Browser/Email/Word/Excel. 1 κλικ επιλογή, διπλό/Enter άνοιγμα. Έγχρωμα SVG από το `AppIcon.svelte`, ίδια σε taskbar, Start, τίτλους και Προβολή Εργασιών. Νέα εφαρμογή = νέο σχέδιο εκεί (το ελέγχει test).                                                                                                                                                                                                                                                                                                                                                                                      | `open-app {appId}` (ίδιο path με taskbar/Start)                        |
| Γραμμή εργασιών (`Taskbar.svelte`)           | Start (λογότυπο Win11), pill «Αναζήτηση» (ανοίγει Start), Προβολή Εργασιών, καρφιτσωμένα με tooltip + ένδειξη «τρέχει». Tray: κρυφά εικονίδια, Wi-Fi/ήχος/μπαταρία **που αντανακλούν το osState** (`data-wifi`, `data-muted`), ρολόι → ημερολόγιο (`CalendarFlyout.svelte`), καμπανάκι. Δεξί κλικ → Διαχείριση εργασιών / Ρυθμίσεις γραμμής. Σε στενή οθόνη (<600px ή μεγάλα γράμματα) γίνεται compact: οι εφαρμογές δεν μπαίνουν ποτέ κάτω από το tray, όσες δεν χωρούν πάνε στο «•••» (μενού με βελάκια/Escape) και η εφαρμογή που δείχνει το μάθημα μένει πάντα ορατή. Φαρδιά μπλε ένδειξη για την εφαρμογή μπροστά, μικρή γκρι για τις υπόλοιπες ανοιχτές. | `open-start-menu`, `open-task-view`, `open-quick-settings`, `open-app` |
| Μενού Έναρξη (`StartMenu.svelte`)            | Αναζήτηση (χωρίς τόνους), Καρφιτσωμένα (χρωματιστά tiles), «Όλες οι εφαρμογές» (αλφαβητική λίστα), Προτεινόμενα (πρόσφατα αρχεία → Εξερεύνηση), χρήστης, Τροφοδοσία (Κλείδωμα/Αναστολή/Τερματισμός/Επανεκκίνηση → inline εξήγηση ότι ο PC της εξάσκησης δεν σβήνει). Esc κλείνει. Ανοίγει με τον κέρσορα στην αναζήτηση· Enter ανοίγει το πρώτο αποτέλεσμα.                                                                                                                                                                                                                                                                                                    | `open-app`                                                             |
| Παράθυρο (`Window.svelte`)                   | Win11 chrome, κουμπιά με aria-label («Ελαχιστοποίηση», «Μεγιστοποίηση»/«Επαναφορά μεγέθους», «Κλείσιμο παραθύρου»), διπλό κλικ στον τίτλο = μεγιστοποίηση, ανενεργό παράθυρο με αχνό τίτλο (`active` prop). Η ελαχιστοποίηση **κρύβει** το παράθυρο χωρίς να χάνεται η δουλειά. Η σειρά μπροστά/πίσω είναι z-index με σταθερό DOM. Το σύρσιμο δεν βγάζει ποτέ το παράθυρο από την οθόνη.                                                                                                                                                                                                                                                                       | `minimize-app`, `maximize-app`, `restore-app`, `close-app`             |
| Γρήγορες ρυθμίσεις (`QuickSettings.svelte`)  | 6 tiles (Wi-Fi με βέλος → λίστα δικτύων, Bluetooth, Λειτουργία πτήσης, Εξοικονόμηση, Νυχτερινός φωτισμός, Προσβασιμότητα), sliders φωτεινότητας/ήχου, σίγαση (κρατά την ένταση), γρανάζι → Ρυθμίσεις. Ασφαλή δίκτυα (`Home_WiFi`, `OTE_Network`, `targetSsid`) ζητούν κωδικό inline, έλεγχος με `config.requiredPassword` όπως το Settings app.                                                                                                                                                                                                                                                                                                                | `connect-wifi {ssid}` (μέσω `Taskbar.onAction`)                        |
| Προβολή Εργασιών (`TaskView.svelte`)         | Thumbnails παραθύρων, × ανά παράθυρο (κλείνει το instance), κλικ επαναφέρει μέσω `restoreApp` (εκπέμπει `restore-app`). Νέα επιφάνεια: εξήγηση σε title. Esc κλείνει.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | `close-app`, `restore-app`                                             |
| Εξερεύνηση (`apps/FileExplorerApp.svelte`)   | Λειτουργικό πεδίο «Αναζήτηση στον φάκελο», πλαϊνή «Γρήγορη πρόσβαση» που ανοίγει τον ομώνυμο φάκελο ή εξηγεί στο status bar.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | ως είχαν (`create-folder`, `rename`, `paste-*`, `drag-drop`, …)        |

## macOS (`mac-simulation`)

| Στοιχείο                                                                       | Τι κάνει                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                | Event / state                                                                 |
| ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Επιφάνεια (`MacDesktop.svelte`)                                                | Ταπετσαρία SVG με λόφους (σκούρα πάνω, ώστε να διαβάζεται η γραμμή μενού), σκοτεινή εκδοχή όταν `machine.appearance === 'dark'`, dim από `machine.brightness`.                                                                                                                                                                                                                                                                                                                                                                                                                          | —                                                                             |
| Γραμμή μενού (`MacMenuBar.svelte`)                                             | Μενού Apple (Σχετικά, **Ρυθμίσεις συστήματος…** → ανοίγει το Settings app χωρίς launch event, App Store, Ύπνος/Επανεκκίνηση/Τερματισμός → εξήγηση, Κλείδωμα), μενού εφαρμογής (Σχετικά, Ρυθμίσεις…, **Τερματισμός ⌘Q**), Αρχείο/Επεξεργασία/Προβολή/Παράθυρο/Βοήθεια (κάθε item εξηγεί). Δεξιά: Wi-Fi popover (διακόπτης + δίκτυα), μπαταρία, Spotlight, **Κέντρο ελέγχου** (Wi-Fi/Bluetooth/AirDrop/Συγκέντρωση/Εμφάνιση, sliders Οθόνη/Ήχος), ζωντανό ρολόι 24ώρου «Τρί 4 Οκτ 10:09». Esc ή κλικ έξω κλείνει. Οι εξηγήσεις βγαίνουν σαν ειδοποίηση πάνω δεξιά, με κουμπί κλεισίματος. | `mac-app-quit {appId}`; Spotlight → `mac-app-opened {source:'spotlight'}`     |
| Dock (`MacDock.svelte`)                                                        | Squircle tiles με vector εικονίδια (`ui/app-icon`, emoji μόνο ως fallback), magnification, tooltip, τελίτσα «τρέχει», διαχωριστικό, **ελαχιστοποιημένα παράθυρα** ως μικρογραφίες (κλικ = επαναφορά) και Κάδος (εξηγεί).                                                                                                                                                                                                                                                                                                                                                                | `mac-app-opened {source:'dock'}`                                              |
| Παράθυρο (`MacWindow.svelte`)                                                  | Φανάρια με hit area 36px και glyph στο hover, **πράσινο = πραγματικό zoom** (`zoomed` prop, γεμίζει μεταξύ menu bar και Dock, toggle). Διπλό κλικ στον τίτλο = zoom. `sidebarClass`: η πλαϊνή στήλη φτάνει πίσω από τα φανάρια· `compact`: μικρό παράθυρο (Αριθμομηχανή).                                                                                                                                                                                                                                                                                                               | `mac-window-closed`, `mac-window-control-used {control:'minimize' \| 'zoom'}` |
| Finder (`apps/FinderMacApp.svelte`)                                            | Toolbar πίσω/μπροστά (ιστορικό, χωρίς re-emit), προβολή λίστα/εικονίδια, αναζήτηση (χωρίς τόνους, ανά φάκελο), sidebar Αγαπημένα από `config.folders` + inert iCloud/Θέσεις, λίστα με στήλες Όνομα/Ημερομηνία/Μέγεθος, path bar. Αντικείμενα: `folder.items` αν δοθούν (`[]` = άδειος), αλλιώς defaults ανά όνομα φακέλου. Διπλό κλικ σε αρχείο → εξήγηση. Φάκελος/προβολή ζουν στο `MacState`. Μάθημα χωρίς `config.folders` δείχνει τους συνηθισμένους φακέλους, χωρίς events.                                                                                                        | `mac-folder-opened {folderId}` (μόνο από sidebar)                             |
| Ρυθμίσεις συστήματος (`apps/MacSettingsApp.svelte`)                            | Δίστηλο με sidebar + αναζήτηση. Λειτουργικά panes: Wi-Fi, Bluetooth, Ήχος, Εμφάνιση (αλλάζει την ταπετσαρία), **Προσβασιμότητα** (μέγεθος κειμένου/δείκτη), Οθόνες (φωτεινότητα). Τα υπόλοιπα εξηγούν ότι δεν είναι στην άσκηση.                                                                                                                                                                                                                                                                                                                                                        | `mac-size-changed {setting, size}`                                            |
| Safari (`apps/SafariMacApp.svelte`)                                            | Αρχική σελίδα με Αγαπημένα, πεδίο διεύθυνσης, πίσω/μπροστά. Δεν φορτώνει πραγματική σελίδα. Η διεύθυνση ζει στο `MacState`.                                                                                                                                                                                                                                                                                                                                                                                                                                                             | `mac-browser-opened {url}`                                                    |
| Σημειώσεις (`apps/NotesMacApp.svelte`)                                         | Φάκελος, λίστα, σελίδα. Το κείμενο ζει στο `MacState`, άρα μένει μετά από ελαχιστοποίηση.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `mac-note-saved {text}`                                                       |
| Mail (`apps/MailMacApp.svelte`), Αριθμομηχανή (`apps/CalculatorMacApp.svelte`) | Ανοίγουν για τα app ids `mail` / `calculator`. Mail: τρία δείγματα μηνυμάτων προς ανάγνωση. Αριθμομηχανή: κάνει πράξεις από αριστερά προς τα δεξιά.                                                                                                                                                                                                                                                                                                                                                                                                                                     | —                                                                             |
| Spotlight (`MacSpotlight.svelte`)                                              | Το πρώτο αποτέλεσμα είναι τονισμένο και ανοίγει με Enter.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               | `mac-app-opened {source:'spotlight'}`                                         |

Νέο προαιρετικό πεδίο config: `folders[].items: {name, kind, modified?, size?}[]`
(validated στο `parseMacSimConfig`, kinds: folder/document/image/pdf/sheet/archive).

## Android & iPhone (`mobile-sim`, `mobile-tap`)

Όλα τα mobile components δέχονται `variant: 'android' | 'samsung' | 'xiaomi' | 'ios'` και το chrome αλλάζει.
Samsung και Xiaomi είναι εμφανίσεις των ίδιων Android μαθημάτων (ίδια ids, goals, events), όχι νέα tracks.
Σήμερα φαίνονται μόνο στο `/demo/mobile-sim`: τα seeded μαθήματα χρησιμοποιούν `android` και `ios`.

| Στοιχείο | iPhone                          | Samsung (One UI)                      | Xiaomi (MIUI/HyperOS)               |
| -------- | ------------------------------- | ------------------------------------- | ----------------------------------- |
| Συσκευή  | Dynamic Island, ένταση αριστερά | Τρύπα κάμερας, όλα τα κουμπιά δεξιά   | Τρύπα κάμερας, όλα τα κουμπιά δεξιά |
| Πλοήγηση | Γραμμή                          | Πρόσφατα · Αρχική · Πίσω              | Πρόσφατα · Αρχική · Πίσω            |
| Αρχική   | Widgets καιρού/ημερολογίου      | Ρολόι και Google πάνω, εφαρμογές κάτω | Μεγάλο λεπτό ρολόι, εφαρμογές ψηλά  |
| Πάνελ    | Control Center                  | Κάρτα συνδέσεων, στρογγυλά πλακίδια   | Δύο μεγάλα πλακίδια, κάθετες μπάρες |
| Πρόσφατα | Κάρτες στη σειρά                | Κάρτες στη σειρά                      | Δύο κάρτες ανά γραμμή               |

- Η οθόνη είναι edge to edge: κάθε εφαρμογή αφήνει χώρο με `--sat` / `--sab`. Σκούρα οθόνη → `data-chrome="light"`, μόνο έγχρωμη κεφαλίδα → `light-top`.
- Το «Πίσω» πατά το `[data-phone-back]` της ανοιχτής οθόνης, αλλιώς πάει στην αρχική.
- Σε Samsung/Xiaomi τα «Πρόσφατα» δουλεύουν παντού· έξω από το `mobile-force-close` δεν στέλνουν event και δεν βαθμολογούν.

Λεπτομέρειες ανά εφαρμογή (Android / iPhone):

| Στοιχείο                                    | Android                                                                                                                               | iPhone                                                                                                | Event / state                                                                                                                                                                                         |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Πλαίσιο (`MobileFrame.svelte`)              | Ώρα αριστερά, σήμα/Wi-Fi/μπαταρία % δεξιά, gesture pill                                                                               | Dynamic Island, έντονη ώρα, home indicator                                                            | Status bar διαβάζει `phone` (Wi-Fi/πτήση/φακός/μπαταρία, `data-status=*`), dim από `phone.brightness`. Pull-down label: «Γρήγορες ρυθμίσεις» / «Κέντρο ελέγχου»                                       |
| Αρχική (`MobileHomeScreen.svelte`)          | Μεγάλο ρολόι + ημερομηνία, 4 στήλες στρογγυλά εικονίδια (vector, `ui/app-icon`), pill αναζήτησης Google (εξηγεί), dock                | 4 στήλες squircles, page dots, frosted dock                                                           | `mobile-app-opened {appId}`                                                                                                                                                                           |
| Πάνελ (`QuickSettingsPanel.svelte`)         | Pill tiles (Wi-Fi, Bluetooth, Φακός, Πτήση, Περιστροφή, Εξοικονόμηση), φωτεινότητα, footer (επεξεργασία/λειτουργία/ρυθμίσεις εξηγούν) | Control Center: 2×2 συνδεσιμότητα, Συγκέντρωση, Περιστροφή, sliders Φωτεινότητα/Ήχος, Φακός, Μπαταρία | `mobile-quick-toggle {tile, on}` — tile ids όπως πριν (+ `rotation`, `saver`, `dnd` που ποτέ δεν ικανοποιούν goal)                                                                                    |
| Τηλέφωνο (`apps/PhoneApp.svelte`)           | Google Phone: καρτέλες πάνω, πράσινο                                                                                                  | Phone: tab bar κάτω (Αγαπημένα/Πρόσφατα/Επαφές/Πληκτρολόγιο)                                          | `mobile-digit-typed`, `mobile-call-placed {number, contactId?}` — **ένα** event ανά κλήση, μετά οθόνη κλήσης με «Τερματισμός κλήσης»                                                                  |
| Μηνύματα SMS (`apps/MessagingApp.svelte`)   | Google Messages: μπλε φούσκες, avatars, αναζήτηση, FAB «Νέο μήνυμα» (εξηγεί)                                                          | iOS Messages: πράσινες SMS φούσκες, κεντρική επικεφαλίδα                                              | `mobile-message-sent`, `mobile-sms-verdict`. Η λίστα δείχνει το τελευταίο μήνυμα.                                                                                                                     |
| Ρυθμίσεις (`apps/MobileSettingsApp.svelte`) | Αναζήτηση + επίπεδη λίστα με χρωματιστά εικονίδια                                                                                     | Grouped inset λίστες, πίσω «‹ Ρυθμίσεις»                                                              | `mobile-font-size-set`, `mobile-wifi-connected`, `mobile-night-mode-set`, `mobile-find-device-set`. Επιπλέον σελίδες Bluetooth/Ήχος/Οθόνη (γράφουν στο `PhoneState`), Ειδοποιήσεις/Ασφάλεια (εξηγούν) |
| Browser (`apps/MobileBrowser.svelte`)       | Chrome: μπάρα πάνω, μενού ⋮                                                                                                           | Safari: μπάρα + toolbar κάτω                                                                          | Host πάντα ευανάγνωστο με λουκέτο/προειδοποίηση· toolbar εξηγεί                                                                                                                                       |
| Κάμερα (`apps/CameraApp.svelte`)            | Viewfinder, λειτουργίες Βίντεο/Φωτογραφία/Πορτρέτο, κλείστρο (εξηγεί), αλλαγή κάμερας                                                 | ίδιο, κίτρινη ενεργή λειτουργία                                                                       | `mobile-qr-scanned`, `mobile-qr-link-opened {url, host, confirmed}`                                                                                                                                   |
| Κατάστημα (`apps/StoreApp.svelte`)          | Play Store header                                                                                                                     | App Store header                                                                                      | `mobile-app-updated`, `mobile-app-installed` — μετά από 0,9″ «Ενημέρωση…/Εγκατάσταση…» (timers καθαρίζονται στο unmount)                                                                              |

Το `MobileTapLesson` (μάθημα 1 κάθε track) αποδίδει πλέον το ίδιο
`MobileHomeScreen` με χρώματα ανά γνωστό app id, ίδια aria-labels «Άνοιγμα X».

## Πώς συνδέεις ένα νέο control με μάθημα (οδηγός για τον επόμενο)

1. **Goal**: πρόσθεσε id στο `src/lib/lessons/goals.ts` και handler στο
   `goalHandlers.ts` (+ test στο `goalHandlers.test.ts`). Namespace `mobile-*` /
   `mac-*` για κινητά/Mac, ώστε events διαφορετικών OS να μη συγκρούονται.
2. **Event**: το component καλεί `onEvent('<action>', data)` (mobile/mac) ή
   `onAction(...)` (Windows). Για Windows chrome εκτός apps, το `Taskbar.onAction`
   φτάνει στο `DesktopLesson.handleAppAction` — δες το `connect-wifi` των
   Quick Settings ως παράδειγμα.
3. **Config**: αν χρειάζεται δεδομένα (δίκτυα, φάκελοι, items), πρόσθεσέ τα στο
   typed config (`mobileSim.ts` / `macSim.ts`) **με validation** στον parser, ώστε
   τα seed contract tests (`src/lib/db/seeds/contracts.test.ts`) να πιάνουν λάθη.
4. **Seed**: νέο μάθημα στο `src/lib/db/seeds/*` (ids αμετάβλητα μόλις shipped).
5. **Test**: browser test που περνάει από το host component (π.χ.
   `MobileSimLesson`) και ελέγχει `onComplete`, όχι εσωτερικά του component.

Έτοιμα για σύνδεση (state υπάρχει, goal ΔΕΝ υπάρχει ακόμη): Windows
night light / brightness / mute, Mac Wi-Fi/Bluetooth/Εμφάνιση/φωτεινότητα/zoom,
κινητό Bluetooth/περιστροφή/εξοικονόμηση/φωτεινότητα/ήχος, iOS Συγκέντρωση.
Πιθανά goals: `set-brightness {min}`, `mac-connect-wifi {ssid}`,
`mobile-set-brightness`, `mac-toggle-dark-mode`. Μηχανική: όπως παραπάνω, ο
handler συγκρίνει το payload με `config.target*`.

## Πώς το επαληθεύεις

```bash
# Browser tests των τεσσάρων προσομοιωτών (113 tests)
npx vitest run --project client src/lib/components/desktop src/lib/components/mac \
  src/lib/components/mobile src/lib/components/apps/FileExplorerApp.svelte.test.ts \
  src/lib/components/lessons/interactive/{DesktopLesson,MacSimLesson,MobileSimLesson,MobileTapLesson}.svelte.test.ts
# Συμβόλαια goals/configs/seeds
npx vitest run --project server src/lib/lessons src/lib/db/seeds
npm run check && npx eslint src/lib/components/{desktop,mac,mobile}
```

Χειροκίνητες ροές (dev server, μία ανά OS):

- **Windows** `/modules/module3/open-application` → tray Wi-Fi → κλείσε Wi-Fi → το
  εικονίδιο γίνεται γκρι· βέλος Wi-Fi → `Coffee_Shop` συνδέεται· ρολόι → ημερολόγιο·
  Start → Τροφοδοσία → Τερματισμός → inline εξήγηση· διπλό κλικ στον τίτλο παραθύρου.
- **Mac** `/modules/mac/quit-app` → Dock «Σημειώσεις» → πράσινο φανάρι (zoom) → ξανά
  (επαναφορά) → κόκκινο (η τελίτσα μένει) → μενού «Σημειώσεις» → Τερματισμός.
  Κέντρο ελέγχου → Εμφάνιση σκοτεινή → αλλάζει η ταπετσαρία.
- **Android** `/modules/android/connect-wifi` → Ρυθμίσεις → Wi-Fi → `SPITI-WIFI` →
  το Wi-Fi φαίνεται στο status bar· `/modules/android/quick-torch` → γραμμή ώρας →
  Φακός → εικονίδιο φακού στο status bar.
- **iPhone** `/modules/iphone/send-sms` → Μηνύματα → Ελένη → γράψε → Αποστολή →
  πράσινη φούσκα + «Παραδόθηκε»· `/modules/iphone/quick-torch` → Κέντρο ελέγχου.

## Γνωστές απλοποιήσεις

- Μπαταρία σταθερή (Windows 74%, Mac 86%, κινητό 82%), δεν αδειάζει.
- Ένα παράθυρο ανά app στο Mac· το minimize κρύβει το παράθυρο (επανέρχεται από το Dock).
- Το `osState` των Windows είναι singleton: δύο ταυτόχρονα mounted Windows
  μαθήματα θα το μοιράζονταν (δεν συμβαίνει στην εφαρμογή· τα tests καλούν `reset()`).
- Η iOS «Αναζήτηση Spotlight», τα widgets και οι σελίδες αρχικής δεν προσομοιώνονται.
- Στο Viber/SMS δεν στέλνεται τίποτα πραγματικά· καμία εξωτερική κλήση, auth ή πληρωμή.
