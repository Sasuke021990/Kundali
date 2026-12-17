/**
 * Every word the app shows. One place, so the wording can be checked and later
 * translated. `{name}` marks a value filled in at the point of use.
 *
 * The per-value sentences live in `copy/values.ts`, keyed by the contract's own
 * unions so coverage is a compile error rather than a blank on screen. They are
 * re-exported here, so `copy` stays one import for callers.
 */
import { VALUE_UNKNOWN } from './copy/values';

export const copy = {
  appName: 'GrahaGanita',
  tagline: 'Simple Planetary Math. No Guesswork.',

  disclaimer:
    'GrahaGanita works out the traditional figures of Vedic astrology and says what each one ' +
    'is called. It does not predict what will happen, and nothing here is professional advice. ' +
    'Use it to read your chart, not to make a decision for you.',

  privacyNotice:
    'To work out your results, the app sends birth details and places to our server. ' +
    'The server does not keep them. It keeps an anonymous ID for this install and, for up to ' +
    '14 days, your internet address. Saved profiles stay on this phone and in the phone’s own backup.',
  locationWhy:
    'Sunrise and Rahu Kaalam depend on where you are. The app uses your approximate location, ' +
    'rounded to about 1 km.',
  exactTimeNeeded: 'Enter the exact birth time. A guessed time gives a wrong chart.',
  firstSave:
    'Saved on this phone. This profile is stored on your phone and its backup, not in an account.',
  placeSomeOfMany: 'Showing {shown} of {total} places in this district.',
  placeSomeOfMatches: 'Showing {shown} of {total} matches.',
  placeDistrictFilter: 'Type a few letters of the district',
  placeNoDistrictMatch:
    'No district here matches those letters. Some are listed under an older name, such as Shimoga for Shivamogga.',
  placeTownFilter: 'Type the first letters of the town or village',
  placeNoTownMatch:
    'Nothing in this district starts with those letters. Try fewer letters, or the nearest town.',
  placeNoTowns: 'No places are listed in this district.',
  placeTypeInstead: 'Type the name instead',
  placeNoDistricts: 'This place is in no district list, so type its name.',
  placeTownByName: 'Type the town name.',

  placeHint: 'Type the town name in English letters for best results.',
  placeNotFound:
    'No match. Try the nearest town, pick the district above, or enter coordinates under Advanced.',
  noSunrise: 'Surya does not rise here today, so there are no daytime windows.',
  beforeSunrise: 'The traditional day changes at sunrise. This is the coming day.',
  chartChanged: 'This chart was recalculated and some positions changed.',
  timeNote: 'This result depends on the exact birth time.',

  // --- Match ---------------------------------------------------------------
  matchScoreTitle: 'The eight measures',
  matchTotal: '{total} of {maximum} points.',
  matchRoles:
    '{groom} was taken as the groom and {bride} as the bride. Several of the measures are counted in that order, so swapping the two can change the figures.',
  matchStandingNote:
    'Two things are read apart from the total: a measure reporting a dosha nothing cancelled, and a Mangala reading that differs between the two. At least one of those applies here, and each has its own figure.',
  matchKootaTitle: 'Measure by measure',
  matchMeasure: '{score} of {max}.',
  matchDoshaStands: 'This measure reports a dosha, and nothing cancelled it.',
  matchDoshaCancelled: 'This measure reports a dosha, and another measure cancelled it.',
  matchBhakootUnknown: 'The count between the two signs did not come through in a form the app can read.',
  /** What the two Mars readings came to, before the word for them. */
  matchManglikNeither: 'Neither reading came out Manglik.',
  matchManglikCancelledHead:
    'A reading came out Manglik and was then cancelled, so neither one stands.',
  matchManglikOneOfTwo: 'One of the two readings came out Manglik.',
  matchManglikBothRead: 'Both readings came out Manglik.',
  matchManglikTitle: 'Mangala',
  matchManglikIs: '{name} has Mangala in one of the houses this reading counts, from the rising sign or from Chandra.',
  matchManglikNot: '{name} has Mangala in none of the houses this reading counts.',
  matchManglikCancelled:
    'For {name} the reading was raised and then cancelled, so it does not stand.',
  matchManglikBoth:
    'Both readings came out Manglik, which this reading treats as settled between the two.',
  matchTermGunMilan: 'Guna Milan',
  matchTermDosha: 'dosha',
  matchManglikOneSided:
    'One of the two readings came out Manglik and the other did not. This reckoning treats that as unsettled, whatever the total says.',
  matchNoChart:
    'The chart for {name} is not on the phone yet. Open that profile to work it out, and this comparison can follow.',
  matchNoProfile: 'Add a birth to compare. This screen needs two.',
  matchNeedsTwo:
    'Only one birth is saved. Add a second, and this screen will compare the two.',
  matchGroomRole: 'The groom',
  matchBrideRole: 'The bride',
  matchPickBoth: 'Choose someone for each role to see the measures.',
  matchSameProfile: 'Choose two different births: a chart compared with itself tells you nothing.',
  matchLoading: 'Comparing the two charts…',
  matchNothingYet:
    'This comparison is not on the phone yet, and the last attempt did not reach the server. It will be here once a connection is.',
  valueUnknown: VALUE_UNKNOWN,
  termHint: 'Explains this word.',
  termClose: 'Close',

  // The day in a paragraph. The one place a sentence is built at runtime: each
  // limb is a whole clause, so one can go missing and leave the rest standing.
  // The four limbs stand under "At sunrise", because all four move on during
  // the day and the paragraph is read at any hour of it.
  todaySummaryName: 'Today’s summary',
  summaryOpenSelf: '{verdict}, and you are in your {planet} chapter.',
  summaryOpenOther: '{verdict}, and {name} is in their {planet} chapter.',
  summaryOpenAlone: '{verdict}.',
  summaryDayLord: '{weekday} belongs to {planet}, {short}.',
  summaryAtSunrise: 'At sunrise {limbs}.',
  summaryTithi: 'the tithi is {value}, {short}',
  summaryNakshatra: 'Chandra sits in {value}, which {short}',
  summaryYoga: 'the yoga is {value}, which is {short}',
  summaryKarana: 'the karana is {value}, {short}',
  summaryBreak: '; ',

  // The day's verdict, and the ladder behind it.
  todayVerdictName: 'Today’s verdict',
  /** The same card over a saved day that is already past. */
  todayVerdictNamePast: 'Verdict for that day',
  bandAvoidDeciding: 'Not a day for deciding',
  bandMixed: 'A mixed day',
  bandGood: 'A good day',
  bandOrdinary: 'An ordinary day',
  bandOrdinaryNote: 'Nothing in your chart or the day marks this one out, either way.',
  todayLadder: 'Checked in this order. The first one that applies decides the day.',
  ladderYes: 'Applies',
  ladderNo: 'No',
  ladderDecided: 'This decided the day',
  reasonChandrashtama: 'Chandra on your eighth',
  reasonTaraHard: 'A difficult star today',
  reasonTaraKind: 'A favourable star today',
  reasonWindow: 'A window running now',
  reasonCombust: 'Budha or Chandra in Surya’s glare',
  reasonOrdinary: 'Nothing else applies',
  todayAddDetails: 'Save your birth details to have your own chart checked too.',

  // Ashtakavarga, read as bands.
  and: 'and',
  chartBinduTerm: 'Bindu',
  chartTransits: 'Crossing your chart now',
  chartTransitsNote:
    'The slow-moving planets, and how well your chart supports the sign each is in: {planets}.',
  chartTransitIn: '{planet} in {sign}',
  chartSignBindus: 'This sign has {bindus} points in your chart.',
  chartOwnBindus: 'Its own table gives the sign {bindus}.',

  // Place picker.
  placeCountry: 'Country',
  placeState: 'State or region',
  placeDistrict: 'District',
  placeTown: 'Town or village',
  placeChange: 'Change',
  placeSearching: 'Searching…',
  placeMore: 'Show more',
  placeNear: '{distance} km from {place}',
  placeAdvanced: 'Advanced',
  placeLatitude: 'Latitude',
  placeLongitude: 'Longitude',
  placeUseCoordinates: 'Use these coordinates',
  placeCoordinateRange: 'Latitude is between -90 and 90. Longitude is between -180 and 180.',

  // Profiles.
  privacyAccept: 'I understand',
  profileName: 'Name',
  profileDob: 'Date of birth',
  profileTob: 'Time of birth',
  profilePlace: 'Birth place',
  profileNotChosen: 'Not chosen yet',
  profileAdvanced: 'Advanced time options',
  profileOffsetMinutes: 'Offset from UTC in minutes',
  profileOffsetWhy: 'Only if the clock used at the birth was not the usual one for that place.',
  profileContinue: 'Continue',
  profileCheck: 'Check these details',
  profileOffset: 'Offset from UTC',
  profileSave: 'Save',
  profileBack: 'Back',
  profileDone: 'Done',
  profileBeforeChange: 'Before the clock change ({offset})',
  profileAfterChange: 'After the clock change ({offset})',
  profileAmbiguous: 'The clocks went back that night, so this time happened twice. Which one was it?',
  profileNonexistent:
    'The clocks went forward that night, so this time never happened. Enter a different birth time.',
  profileAdd: 'Add a profile',
  profileEdit: 'Edit',
  profileDelete: 'Delete',
  profileDeleteAsk: 'Delete this profile and its saved chart? This cannot be undone.',
  profileDeleteYes: 'Delete it',
  profileDeleteNo: 'Keep it',
  profileIsMine: 'Mine',
  profileMakeMine: 'This one is mine',
  profileMine: 'Mine',
  profileOthers: 'Others',
  profileNone: 'No profiles yet.',
  profileShowing: 'Showing',
  profileChange: 'Change',

  // Chart.
  chartStyle: 'Chart style',
  chartNorth: 'North Indian',
  chartSouth: 'South Indian',
  chartAscendant: 'As',
  chartPada: 'pada',
  chartRetrograde: 'Retrograde',
  chartCombust: 'Combust',
  chartPlanets: 'Planets',
  /**
   * The details the server already sends and no other tab shows, in plain
   * words. Each traditional word sits beside the sentence as a tappable term.
   */
  /**
   * The four cards a reader new to astrology sees on the Chart tab. The
   * detailed sections below them stay in the code but are not shown.
   */
  chartBirthName: 'At birth',
  chartRisingSign: 'Rising sign',
  chartMoonSign: 'Chandra sign',
  chartBirthStar: 'Birth star',
  chartPictureName: 'Birth chart',
  chartStrengthsName: 'Strengths',
  chartStrengthsIntro:
    'The chart’s points give each part of life a score. These have the most and the least.',
  chartStrengthsMost: 'Most support',
  chartStrengthsLeast: 'Least support',
  chartStrengthsWhere: '({house})',
  chartRightNowName: 'Right now',
  chartRightNowAsOf: 'As of {date}.',
  chartRightNowLine: '{planet} is passing through the {house}: {topic}.',
  chartRightNowFuture: 'The Future tab has the dates each one moves on.',
  chartPlacing: '{sign} {degrees}°, house {house}',
  chartDignityExalted: 'In its strongest sign.',
  chartDignityOwn: 'In a sign it rules, where it is at home.',
  chartDignityDebilitated: 'In its weakest sign.',
  chartDignityNeutral: 'In a sign that neither strengthens nor weakens it.',
  chartRulesOne: 'Rules house {house}.',
  chartRulesMany: 'Rules houses {houses}.',
  chartRulesNone: 'Rules no house.',
  chartLooksOne: 'Looks at house {house}.',
  chartLooksMany: 'Looks at houses {houses}.',
  chartLooksMeans: '“Looks at” is a planet’s aspect: the houses it influences from where it sits.',
  chartWarMeans: 'In a planetary war: within one degree of another planet, so the two contest each other.',
  chartNavamshaMeans:
    'The navamsha cuts each sign into nine parts and reads them as a second chart. It is a check on how strong each planet really is.',
  chartNavamshaRising: 'Navamsha rising sign: {sign}.',
  chartNavamshaPlanets: 'Planets in the navamsha',
  chartNavamshaPart: 'Part {part} of the nine parts of {sign}.',
  chartVargottamaMeans: 'In the same sign in both charts, so its strength or weakness there counts twice.',
  chartPushkaraMeans: 'In a pushkara part, one that tradition counts as especially good.',
  chartNowName: 'Where the planets are now',
  chartNowOn: 'Worked out on {date}, when Today last updated.',
  chartNowPlace: 'House {fromRising} from the rising sign, house {fromMoon} from the Chandra sign.',
  chartNowNone: 'This appears once Today has worked out the day.',
  chartHowName: 'How this chart was worked out',
  chartHowZodiac: 'Star-based zodiac, corrected by {system} at {degrees}°.',
  chartHowPlace: 'Birth place: {latitude}, {longitude}.',
  chartHowUtc: 'Birth moment in universal time (UTC): {time} on {date}.',
  chartHowSeaLevel: 'Height above sea level was not known, so sea level was used.',
  chartHowHeight: 'Height above sea level: {metres} m.',
  chartNorthOf: '{degrees}° N',
  chartSouthOf: '{degrees}° S',
  chartEastOf: '{degrees}° E',
  chartWestOf: '{degrees}° W',
  chartHouseEmpty: 'No planets in this house.',
  chartClose: 'Close',
  chartKey: 'Short names',
  chartKeyRetrograde: '(R) means the planet is moving backwards against the stars.',
  chartNone: 'No chart yet. Add a profile to see one.',
  chartLoading: 'Working out the chart…',
  chartTabNavamsha: 'Navamsha',
  chartTabAshtakavarga: 'Ashtakavarga',
  chartCalculatedOn: 'Calculated on {date}.',
  chartSarva: 'Points by sign',
  chartBhinna: 'Points each planet gives',
  chartTotalBindus: 'Total',
  chartBenchmark: 'Average for a sign',

  // Today.
  todayUseLocation: 'Use my location',
  todayChoosePlace: 'Choose a place',
  todayChangePlace: 'Change place',
  todayAtSunrise: 'At sunrise',
  todayNow: 'Now',
  todayComingDay: 'The coming day',
  todayRunningDay: 'The day running now',
  /** The kind of thing a value is, after it: "Shukla Panchami (Tithi)". */
  todayKind: '({kind})',
  todayPointMark: '•',
  todayTithi: 'Tithi',
  todayNakshatra: 'Nakshatra',
  todayYoga: 'Yoga',
  todayKarana: 'Karana',
  todayDayLord: 'Day lord',
  todaySunrise: 'Sunrise',
  todaySunset: 'Sunset',
  todayWindows: 'Windows to avoid',
  todayRahu: 'Rahu Kaalam',
  todayGulika: 'Gulika Kaalam',
  todayYamaganda: 'Yamaganda',
  /** What each window is, and what the tradition avoids it for. */
  todayRahuMeans:
    'About ninety minutes of each day, falling at a different hour depending on the weekday. Traditionally avoided for starting anything new, signing, or setting out.',
  todayYamagandaMeans:
    'An eighth of the daylight, at an hour set by the weekday. Traditionally avoided for journeys and for anything you need to carry through to a finish.',
  todayGulikaMeans:
    'The mildest of the three, an eighth of the daylight at an hour set by the weekday. Traditionally avoided for beginnings, though what is done in it is said to repeat, so it’s sometimes chosen deliberately for things you want to recur.',
  todayWindowNow: '{window} now, until {time}',
  todayWindowTimes: '{start} to {end}',
  todayEnded: 'Ended',
  todayOld: 'This is the day of {date}, the last one saved.',
  todayRetry: 'Retry',
  todayLoading: 'Working out today…',
  todayPeriodName: 'Running period',
  /** Whose chapter it is: the reader's own, or someone they keep a chart for. */
  todayChapterSelf: 'Your {planet} chapter runs to {until}.',
  todayChapterOther: '{name}’s {planet} chapter runs to {until}.',
  /** The same two, for a saved answer that carries no dates. */
  todayChapterSelfUndated: 'Your {planet} chapter is running.',
  todayChapterOtherUndated: '{name}’s {planet} chapter is running.',
  /** One per level, so the date can never be read against the wrong one. */
  todayNextChapter: 'Next change on {date}, when {planet} takes over the current chapter.',
  todayNextPeriod: 'Next change on {date}, when {planet} takes over the current period.',
  todayNextStretch: 'Next change on {date}, when {planet} takes over the current stretch.',
  todayLevelChapter: 'Chapter',
  todayLevelPeriod: 'Period',
  todayLevelStretch: 'Stretch',
  todayLevelValue: '{planet}, to {date}',
  todayAddProfile: 'Add your birth details',

  // Failures.
  offline: 'No internet connection.',
  serviceDown: 'The service is not answering. Try again.',
  serviceBusy: 'Service busy, try again in {seconds} seconds.',
  updateRequired: 'Update the app to continue. Your saved charts are still here.',
  // The Areas section.
  areaSelf: 'Self and vitality',
  areaMoney: 'Money and income',
  areaHome: 'Home and family',
  areaCareer: 'Career and standing',
  areaPartnership: 'Partnership',
  areaStrong: 'Strongly supported',
  areaFavourable: 'Favourable',
  areaDivided: 'Divided',
  areaStrain: 'Under strain',
  areaQuiet: 'Nothing notable',
  areaRank: '{n} of {of}',
  areaBasedOn: 'Based on {n} rules',
  areaBasedOnOne: 'Based on 1 rule',
  areaWeighting: 'The rules are counted, not weighed: each one here carries the same weight.',
  /** The one affordance every card that states a verdict carries. */
  whyThis: 'Why this?',
  profileManageHint: 'Opens the list of saved profiles',
  chartTitle: 'Chart',
  readingTitle: 'Reading',
  /**
   * The paragraph at the top of Reading. `{chart}` is whose chart the first
   * sentence is about and "It" after that; `{areas}` is one or more area
   * names, joined by `readingListLast`.
   */
  readingSummaryName: 'Reading summary',
  readingChartSelf: 'Your chart',
  readingChartOther: '{name}’s chart',
  readingChartAgain: 'It',
  readingStrong: '{chart} is clearest about {areas}.',
  readingFavourable: '{chart} is mostly good for {areas}.',
  readingDivided: '{chart} is split on {areas}.',
  readingStrain: '{chart} asks for effort in {areas}.',
  readingQuiet: '{chart} says little about {areas}.',
  readingLiveMainSelf: 'Your current main period, run by {planet}, works through {areas}.',
  readingLiveMainOther: '{name}’s current main period, run by {planet}, works through {areas}.',
  readingLiveSubSelf: 'Your current sub-period, run by {planet}, works through {areas}.',
  readingLiveSubOther: '{name}’s current sub-period, run by {planet}, works through {areas}.',
  readingListLast: '{rest}, and {last}',
  readingListBreak: ', ',
  /**
   * Row five is the harshest thing on the screen, and the per-area line says
   * where the effort goes without saying what it does not claim. This is about
   * the method rather than the area, so it is one sentence and not five.
   */
  areaStrainHedge: 'A chart says where the effort goes, not what will happen.',
  areaSupporting: 'What supports it',
  areaOpposing: 'What works against it',
  areaLiveNow: 'Active now. The current main period is run by {planet}, which is tied to this area.',
  areaLiveSubPeriod:
    'Active now. The current sub-period is run by {planet}, which is tied to this area.',
  areaComingTransit: 'From {date}, {planet} moves into this part of your chart.',
  areaComingPeriodMain:
    'From {date}, this part of your chart comes under {planet} for a main period.',
  areaComingPeriodSub: 'From {date}, this part of your chart comes under {planet} for a sub-period.',
  areaComingPeriodShort:
    'From {date}, this part of your chart comes under {planet} for a shorter sub-period.',
  areaNoProfile: 'Save your birth details to see how your chart reads.',

  // The Future tab. Each sentence is whole: the dates are filled in, but no
  // clause is assembled from pieces at runtime, since Hindi and Kannada word
  // order will not survive that.
  futureTitle: 'What is ahead',

  // The Future tab as four cards: Summary, Days ahead, Life chapters, Shani.
  futureSummaryName: 'Summary',
  futureSummaryPeriod: 'Life period:',
  futureSummarySub: 'Sub-period:',
  futureSummaryDays: 'Next {n} days:',
  futureSummaryNextGood: 'Next good day:',
  futureSummarySadeSati: 'Sade Sati:',
  futureUntil: '{planet}, until {date}',
  futureGoodDaysNone: 'No good days',
  futureGoodDaysOne: '1 good day',
  futureGoodDaysMany: '{n} good days',
  futureNotForDeciding: '{n} not for deciding',
  futureNoGoodDay: 'None before {date}',
  futureSadeSatiNext: 'not now. The next one starts on {date}.',
  futureSadeSatiNone: 'not now.',
  futureSadeSatiRunning: 'running now.',
  futureSadeSatiPhase: 'running now, in its {phase} phase.',

  futureDaysName: 'Days ahead',
  futureTapHint: 'Tap a date to see its plan.',
  futureDayName: 'Selected day',
  futureBack: '‹ Back',
  futureBackLabel: 'Back to the calendar',
  futurePrevMonth: 'Previous month',
  futureNextMonth: 'Next month',
  futureDayLabel: '{date}, {band}',
  futureDayOutside: '{date}, outside the forecast',
  futureDayToday: 'today',
  futureLegendOrdinary: 'No mark: an ordinary day',
  futureWhyOne: '{marks} makes it {band}.',
  futureWhyMany: '{marks} make it {band}.',
  futureWhyOrdinary: 'Nothing in this chart marks the day out, either way.',
  futureWhyGoodBand: 'a good day',
  futureWhyMixedBand: 'mixed',
  futureWhyAvoidBand: 'a day to hold off on decisions',
  futureWeightGood: 'Tradition counts it among the better days.',
  futureWeightMixed: 'It goes better when kept simple.',
  futureWeightAvoid: 'Tradition takes this mark seriously.',
  futureMarkTara: 'the {gloss} star ({name})',
  futureMarkOutshone: '{planet} close to Surya',
  futureMarkChandrashtama: 'Chandra on the eighth sign from the birth Chandra sign',
  futureLeanArea: 'Its attention leans towards {topic}, an area this chart {phrase}.',
  futureLeanPlain: 'Its attention leans towards {topic}.',
  futurePlanGood: 'Good for',
  futurePlanLater: 'Better on another day',
  futurePlanHelps: 'What helps',
  futureNextGood: 'Next good day:',
  futureNextGoodDate: '{date}, for anything moved from this day.',
  futureNextGoodNone: 'No good day falls before {date}.',
  futureMainChange: '{from}’s main period ends on this day, and {to}’s begins.',
  futureSubChange: '{from}’s sub-period ends on this day, and {to}’s begins.',
  futureSignChange: '{planet} moves into {sign} on this day.',
  futureMoreDetails: 'More details',
  futureFewerDetails: 'Fewer details',
  futureDetailTara: 'The day’s star',
  futureDetailTaraText: 'Counted from the birth star, this day’s star is {name}, the “{gloss}” star.',
  futureDetailLean: 'Where the day leans',
  futureDetailLeanText:
    'Chandra is passing through the {house}: {topic}. Chandra moves to the next house every two or three days, and tradition reads the house it passes as where the day’s attention tends to go.',
  futureDetailLeanReading: 'Over the long run, the Reading tab finds this chart {phrase} {area}.',
  futureDetailOutshone: 'Close to Surya',
  futureDetailOutshoneText:
    '{planet} is very close to Surya on this day. Tradition says a planet this close is outshone. What it stands for, {stands}, works less clearly until it moves away.',
  futureDetailChandrashtama: 'Chandra on the eighth',
  futureDetailChandrashtamaText:
    'Chandra is passing the eighth sign from the birth Chandra sign. Tradition holds judgement less reliable then, so it is not a day for decisions that can’t be undone.',

  futureChaptersName: 'Life chapters',
  futureChaptersIntro:
    'Tradition divides life into chapters, each run by one planet for a set number of years. Shorter sub-periods run inside each chapter.',
  futureNowLabel: 'Now',
  futureWithinLabel: 'Within it',
  futureComingLabel: 'Coming next',
  futurePeriodName: '{planet}’s period',
  futureSpan: '{start} to {end}',
  futureAgeSpan: 'Age {from} to {to}.',
  futureAgeFromBirth: 'From birth to age {to}.',
  futureYearOne: '1 year',
  futureYearsMany: '{n} years',
  futureYearsInAll: '{total} in all.',
  futureYearsProgress: '{total} in all: about {done} done, {left} to go.',
  futureYearsEnding: '{total} in all, with less than a year to go.',
  futureYearsBegun: '{total} in all, begun within the past year.',
  futurePeriodNote: 'Tradition links {planet}’s period with {theme}.',
  futureSubNote: 'Tradition links {planet}’s sub-period with {theme}.',
  futureSubNow: '{planet}’s sub-period, until {end}.',
  futureSubAfter: 'After that: {planet}’s sub-period, until {end}.',
  futureAllChapters: 'All chapters',
  futureFewerChapters: 'Fewer chapters',
  futureChapterFinished: 'Finished',

  futureShaniName: 'Shani',
  futureShaniNow: 'Shani is now in {sign}.',
  futureShaniPace:
    'Shani takes about two and a half years to cross a sign, and about 30 years to go round all twelve. Three of its passes have names.',
  futureCycleNext: 'Not now. The next one starts on {date}.',
  futureCycleNone: 'Not now.',
  futureCycleRunning: 'Running now.',
  futureCyclePhase: 'Running now, in its {phase} phase.',
  futureSadeSatiWhat:
    'Sade Sati means “seven and a half”. It is the roughly seven and a half years Shani takes to pass the sign before the Chandra sign, the Chandra sign itself and the sign after it, about two and a half years in each.',
  futureSadeSatiTradition:
    'Tradition reads it as a time of hard work, slower results and more responsibility, which builds patience. The middle stretch, over the Chandra sign, is held to be the most demanding. It comes round about every 30 years.',
  futureSadeSatiSigns: 'For this chart, Shani passes {rising}, then {peak}, then {setting}.',
  futureSadeSatiLast: 'The last one ran from {start} to {end}.',
  futureAshtamaWhat:
    'Ashtama means “eighth”. It is the roughly two and a half years Shani spends in the eighth sign from the Chandra sign.',
  futureAshtamaTradition:
    'Tradition reads it as a time when plans meet hidden obstacles and progress is slow, so steady routine tends to serve better than big changes. It comes round about every 30 years.',
  futureAshtamaSign: 'For this chart, that sign is {sign}.',
  futureKantakaWhat:
    'Kantaka means “thorn”. It is the roughly two and a half years Shani spends in the fourth sign from the Chandra sign, or from the rising sign.',
  futureKantakaTradition:
    'Tradition reads it as a time of small, nagging troubles, like a thorn underfoot, felt most at home and in family matters. Patience is held to help most.',
  futureKantakaSign: 'For this chart, that is {moon} from the Chandra sign, or {lagna} from the rising sign.',
  futureTimelineTitle: 'The chapters of your life',
  futureNotableTitle: 'Dates worth knowing',
  futureSaturnTitle: 'Shani',
  futureRunningNow: 'Running now',
  futureChapter: '{lord}, from {start} to {end}.',
  futureSubPeriod: '{lord}, from {start} to {end}.',
  futureExpandHint: 'Opens this chapter to its sub-periods.',
  futureCollapseHint: 'Closes this chapter.',
  futureNothingNotable:
    'Nothing stands out between now and {until}. The chart marks no date in this stretch either way.',
  futureLoading: 'Working out what is ahead…',
  futureNotableChandrashtamaDay: 'On {date}, Chandra crosses the eighth sign from your birth Chandra.',
  futureNotableChandrashtamaSpan:
    'From {date} to {until}, Chandra crosses the eighth sign from your birth Chandra.',
  futureNotableCombustionDay: 'On {date}, a planet sits too close to Surya to be read clearly.',
  futureNotableCombustionSpan:
    'From {date} to {until}, a planet sits too close to Surya to be read clearly.',
  futureNotableFrictionDay: 'On {date}, the day-star count reads against you.',
  futureNotableFrictionSpan: 'From {date} to {until}, the day-star count reads against you.',
  futureNotablePeakDay: 'On {date}, the day-star count reads in your favour.',
  futureNotablePeakSpan: 'From {date} to {until}, the day-star count reads in your favour.',
  futureNotableDashaChangeDay: 'On {date}, one of your periods turns over into the next.',
  futureNotableDashaChangeSpan: 'From {date} to {until}, your periods turn over.',
  futureNotableSignChangeDay: 'On {date}, {planet} moves into {sign}.',
  futureNotableSignChangeSpan: 'From {date} to {until}, {planet} moves into {sign}.',
  /** What Saturn is doing, before the names for it. */
  futureSaturnCrossing: 'Shani is crossing your Chandra sign.',
  futureSaturnPressing: 'Shani is standing on a place it presses from.',
  futureSaturnClear:
    'Shani is in {sign}, and none of the transits this app watches is running.',
  futureNotableSummary: '{n} dates stand out between now and {until}.',
  futureNotableSummaryOne: 'One date stands out between now and {until}.',
  futureSaturnNow: 'Shani is in {sign} at the moment.',
  futureTermPeriod: 'Running period',
  futureTermTaraBala: 'Tara Bala',
  futureTermSignChange: 'Houses',
  futureTermChandrashtama: 'Chandrashtama',
  futureSadeSati: 'Sade Sati',
  futureAshtamaShani: 'Ashtama Shani',
  futureKantakaShani: 'Kantaka Shani',
  futureSaturnActive: 'This one is running now.',
  futureSaturnPhase: 'It is in its {phase} phase.',
  futureSaturnNext: 'The next one opens on {date}.',
  futureSaturnNoDate: 'The chart gives no date for the next one.',
  futureNoForecast:
    'These dates need a forecast, and none is on the phone yet. Open this tab with a connection to fetch one.',
  futureNoCycle:
    'Your chapters need one fetch, and none is on the phone yet. Open this tab with a connection to fetch them.',
  futureNoProfile: 'Save your birth details to see what is ahead.',

} as const;

export type CopyKey = keyof typeof copy;

export {
  DAY_LORD,
  DAY_LORD_LABEL,
  DAY_LORD_SHORT,
  DIGNITY,
  GRAHA,
  RASHI,
  rashiName,
  KARANA,
  KARANA_SHORT,
  NAKSHATRA,
  NAKSHATRA_SHORT,
  PLANET,
  POTENCY,
  POTENCY_LABEL,
  RISK,
  RISK_LABEL,
  SADE_SATI_PHASE,
  SADE_SATI_PHASE_LABEL,
  SIGN,
  TARA,
  TARA_LABEL,
  TITHI,
  TITHI_SHORT,
  WEEKDAY,
  YOGA,
  YOGA_SHORT,
  describe,
  grahaName,
  meaningOf,
} from './copy/values';
export type {
  DayLord,
  Dignity,
  KaranaName,
  NakshatraName,
  PlanetName,
  Potency,
  RiskCode,
  SadeSatiPhase,
  SignName,
  TaraBala,
  TithiName,
  YogaName,
} from './copy/values';

/** Fills `{name}` placeholders. */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) =>
    key in values ? String(values[key]) : whole,
  );
}
