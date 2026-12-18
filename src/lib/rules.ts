/** Das offizielle ARAM-/AAA-Regelwerk (Inhalt aus der Anforderungsliste). */
export interface Rule {
  paragraph: number;
  title: string;
  body: string[];
  list?: string[];
}

export const RULES: Rule[] = [
  {
    paragraph: 1,
    title: "Die AAA-Pflicht",
    body: [
      "Wer sich für ein AAA einschreibt, verpflichtet sich, so lange zu spielen, bis mindestens ein Sieg erzielt wurde.",
    ],
  },
  {
    paragraph: 2,
    title: "Das Warm-ARAM",
    body: [
      "Das erste ARAM des Abends zählt nicht zur AAA-Serie. Es dient ausschließlich dem Aufwärmen und wird als Warm-ARAM bezeichnet. Auch ein Sieg ändert daran nichts.",
    ],
  },
  {
    paragraph: 3,
    title: "Die Pentakill-Steal-Pflicht",
    body: [
      "Pentakills müssen unter allen Umständen gestealed werden. Jeder Spieler ist verpflichtet, seinen Beitrag zur Verhinderung eines Pentakills des Mitspielers zu leisten. Zögern ist keine Option.",
    ],
  },
  {
    paragraph: 4,
    title: "Aufgabe ist keine Option",
    body: ["Ein Spiel darf unter keinen Umständen absichtlich aufgegeben werden.", "Dies gilt insbesondere:"],
    list: [
      "Wenn das eigene Team am Verlieren ist.",
      "Wenn das eigene Team am Gewinnen ist und jemand trollen möchte.",
      "Wenn dadurch ein gegnerischer oder eigener Pentakill verhindert werden könnte.",
    ],
  },
  {
    paragraph: 5,
    title: "Die heiligen Heal-Relikte",
    body: [
      "Heal-Relikte müssen immer eingesammelt werden.",
      "Sie dürfen niemals dem Spieler überlassen werden, der sie am dringendsten benötigt.",
      "Zur Sicherstellung der Reliktübernahme ist ausdrücklich auch der Einsatz von Flash gestattet.",
    ],
  },
  {
    paragraph: 6,
    title: "Die 18-Uhr-Regel",
    body: [
      "Ein AAA darf frühestens um 18:00 Uhr gestartet werden.",
      "Alles vor 18:00 Uhr gilt als Nachmittag und erfüllt nicht die Anforderungen an einen ordentlichen ARAM-Abend.",
    ],
  },
  {
    paragraph: 7,
    title: "Neue Spieler in der Lobby",
    body: [
      "Tritt ein neuer Spieler der AAA-Lobby bei und entscheidet sich zu spielen, nimmt er automatisch am AAA teil und muss es – wie alle anderen (§ 1) – bis zum Sieg zu Ende spielen.",
      "Haben die Spieler seiner Lobby ihr AAA bereits abgeschlossen, beginnt das AAA für die ganze Lobby von vorne – gemeinsam mit dem neuen Spieler.",
      "Auch der neue Spieler braucht sein Warm-ARAM (§ 2). Bevor er ins AAA einsteigt, gilt deshalb:",
    ],
    list: [
      "Entweder spielt er sein Warm-ARAM vorher allein,",
      "oder die ganze Lobby spielt gemeinsam ein neues Warm-ARAM.",
      "Auch dieses Warm-ARAM zählt nicht zur AAA-Serie – ein Sieg ändert daran nichts.",
    ],
  },
  {
    paragraph: 8,
    title: "Die AAA-Session",
    body: [
      "Das AAA ist an die Session gebunden: Es gilt für den Abend, an dem es begonnen wurde.",
      "Solange eine AAA-Session läuft, hat das AAA Vorrang. Erst wenn es abgeschlossen ist, darf ARAM einfach nur zum Spaß gespielt werden.",
    ],
  },
  {
    paragraph: 9,
    title: "Allgemeine Gültigkeit",
    body: [
      "Die Regeln gelten für alle Teilnehmer gleichermaßen. Ausreden, Diskussionen und individuelle Interpretationen sind nicht zulässig.",
    ],
  },
];

export const RULES_MOTTO = "Möge der Bessere stealen.";
