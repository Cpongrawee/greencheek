/* trip.js: rules for trips during work: whether the bird can go, where, what it brings back, the collection, seeds and the garden. No drawing, so it can be tested alone
   Things of the whole home are in F.trip, things of one bird in b.trips */
'use strict';
const Trip = (() => {
  const L = typeof module !== 'undefined' ? require('./life.js') : Life,
    { H, DAY, clamp } = L,
    MIN = 6e4,
    LEG = 30 * MIN,
    OWED = 10,
    KEEP = 1000,
    SHOW = 3,
    STORM = 8,
    WARM = 24;
  // need: trips required before this place opens, cost: energy used, LIVE: how many places have pictures and finds
  const PLACES = [
      { id: 'yard', th: tr('สวนหลังบ้าน', 'Back garden'), need: 0, cost: 8 },
      { id: 'orchard', th: tr('สวนผลไม้', 'Orchard'), need: 10, cost: 12 },
      { id: 'river', th: tr('แม่น้ำ', 'River'), need: 25, cost: 16 },
      { id: 'forest', th: tr('ป่า', 'Forest'), need: 50, cost: 22 },
      { id: 'mountain', th: tr('ภูเขา', 'Mountain'), need: 100, cost: 30 },
    ],
    LIVE = 5;
  const PICS = 2; // picture angles per place

  // finds: [id, name, rarity: 0 common, 1 uncommon, 2 rare, description]
  const FINDS = {
    yard: [
      ['leaf', tr('ใบไม้รูปหัวใจ', 'Heart-shaped leaf'), 0, tr('ใบเดียวในพุ่มที่เป็นรูปนี้', 'The only one like it on the bush')],
      ['sparrow', tr('ขนนกกระจอก', 'Sparrow feather'), 0, tr('มีใครสลัดทิ้งไว้บนรั้ว', 'Someone shook it off on the fence')],
      ['snail', tr('เปลือกหอยทาก', 'Snail shell'), 0, tr('ว่างเปล่า เจ้าของย้ายออกไปแล้ว', 'Empty. The owner has moved out')],
      ['petal', tr('ดอกลีลาวดี', 'Frangipani flower'), 0, tr('ยังหอมอยู่เลย', 'It still smells lovely')],
      ['peg', tr('ไม้หนีบผ้า', 'Clothes peg'), 0, tr('หวังว่าเจ้าของจะไม่ตามหา', "Let's hope nobody is looking for it")],
      ['twig', tr('กิ่งไม้สองแฉก', 'Forked twig'), 0, tr('คาบมาอย่างทุลักทุเล', 'Carried home with great difficulty')],
      ['clover', tr('ใบโคลเวอร์', 'Clover leaf'), 0, tr('สามแฉก เกือบจะโชคดีแล้ว', 'Three leaves. Almost lucky')],
      ['button', tr('กระดุมสีฟ้า', 'Blue button'), 1, tr('หลุดมาจากเสื้อของใครสักคน', "Lost from somebody's shirt")],
      ['ribbon', tr('ริบบิ้นแดง', 'Red ribbon'), 1, tr('ปลิวมาติดอยู่บนกิ่งไม้', 'The wind left it on a branch')],
      ['marble', tr('ลูกแก้ว', 'Glass marble'), 1, tr('กลิ้งหนีหลายรอบกว่าจะคาบได้', 'It rolled away several times')],
      ['clover4', tr('โคลเวอร์สี่แฉก', 'Four-leaf clover'), 2, tr('มันหาเจอจนได้', 'Found one at last')],
      ['key', tr('กุญแจทองเหลืองเก่า', 'Old brass key'), 2, tr('ไม่มีใครรู้ว่าไขอะไร', 'Nobody knows what it opens')],
    ],
    orchard: [
      ['apple', tr('ดอกแอปเปิล', 'Apple blossom'), 0, tr('ร่วงลงมาบนหัวมันพอดี', 'It landed right on a small head')],
      [
        'pit',
        tr('เมล็ดเชอร์รี่', 'Cherry stone'),
        0,
        tr('เนื้อข้างนอกหายไปอย่างมีพิรุธ', 'The fruit has suspiciously disappeared'),
      ],
      ['cork', tr('จุกไม้ก๊อก', 'Cork'), 0, tr('มีรอยแทะเพิ่มมาสองรอย', 'Now with two extra bite marks')],
      ['bark', tr('เปลือกไม้ลายคลื่น', 'Wavy bark'), 0, tr('ลอกออกมาเป็นแผ่นสวย', 'It peeled off in one fine sheet')],
      ['berry', tr('ลูกเบอร์รี่', 'Berries'), 0, tr('เหลือมาฝากหนึ่งพวง', 'One bunch was left for you')],
      ['dove', tr('ขนนกพิราบ', 'Pigeon feather'), 0, tr('เทานวล นุ่มมาก', 'Soft grey and very smooth')],
      ['stem', tr('ใบแอปเปิลติดก้าน', 'Apple leaf on its stem'), 0, tr('คาบมาทั้งก้าน', 'Brought home stem and all')],
      ['comb', tr('รังผึ้งชิ้นเล็ก', 'Piece of honeycomb'), 1, tr('ว่างแล้ว ผึ้งไม่ว่าอะไร', "Empty now. The bees didn't mind")],
      ['tag', tr('ป้ายชื่อต้นไม้', 'Tree label'), 1, tr('ตอนนี้มีต้นหนึ่งไม่มีชื่อ', 'Somewhere a tree has lost its name')],
      ['jay', tr('ขนสีฟ้าของนกเจย์', 'Blue jay feather'), 1, tr('ฟ้าสดจนมันหวง', 'So blue it was hard to give away')],
      ['robin', tr('เปลือกไข่สีฟ้า', 'Blue eggshell'), 2, tr('ลูกนกในนั้นฟักออกไปแล้ว', 'The chick inside has already hatched')],
      ['gold', tr('ใบไม้สีทอง', 'Golden leaf'), 2, tr('ใบเดียวทั้งสวนที่เปลี่ยนสี', 'The only one in the orchard to turn')],
    ],
    river: [
      [
        'stone',
        tr('หินแบน', 'Flat stone'),
        0,
        tr('กลมแบนพอดี ถ้าเป็นเราคงปาให้กระดอนน้ำ', 'Perfect for skipping across the water'),
      ],
      ['shell', tr('เปลือกหอยสองฝา', 'Clam shell'), 0, tr('ข้างในเหลือบสีรุ้งนิดๆ', 'A hint of rainbow inside')],
      ['reed', tr('ธูปฤๅษี', 'Cattail'), 0, tr('ยาวกว่าตัวมันเอง', 'Longer than the bird that carried it')],
      ['duck', tr('ขนเป็ด', 'Duck feather'), 0, tr('กันน้ำได้ดีกว่าขนของมัน', "Better in the rain than a conure's")],
      ['drift', tr('ไม้ลอยน้ำ', 'Driftwood'), 0, tr('น้ำขัดจนเรียบลื่น', 'Worn smooth by the water')],
      ['willow', tr('ใบหลิว', 'Willow leaf'), 0, tr('เรียวยาว ลอยมาตามน้ำ', 'Long and slim, it came down the river')],
      [
        'horse',
        tr('ก้านหญ้าถอดปล้อง', 'Horsetail stem'),
        0,
        tr('มันถอดเล่นไปแล้วหนึ่งปล้อง', 'One joint has already been pulled apart'),
      ],
      [
        'glass',
        tr('เศษแก้วขัดน้ำ', 'Sea glass'),
        1,
        tr('คมหายหมดแล้ว เหลือแต่สี', 'The sharp edges are gone, only colour is left'),
      ],
      ['king', tr('ขนนกกระเต็น', 'Kingfisher feather'), 1, tr('เจ้าของพุ่งลงน้ำเร็วมาก', 'Its owner dived in very fast')],
      ['boat', tr('เรือกระดาษ', 'Paper boat'), 1, tr('ล่องมาไกล ไม่รู้ใครพับ', 'It sailed a long way. Who folded it?')],
      ['pearl', tr('ไข่มุกน้ำจืด', 'Freshwater pearl'), 2, tr('เม็ดเล็กนิดเดียว แต่มันตาไว', 'Tiny, but sharp eyes found it')],
      [
        'bottle',
        tr('จดหมายในขวดจิ๋ว', 'Letter in a tiny bottle'),
        2,
        tr('ข้างในเขียนว่า ขอให้วันนี้เป็นวันที่ดี', 'It says: have a good day'),
      ],
    ],
    forest: [
      ['acorn', tr('ลูกโอ๊ก', 'Acorn'), 0, tr('แย่งมาจากกระรอกได้หนึ่งลูก', 'Won from a squirrel')],
      [
        'fern',
        tr('ยอดเฟิร์นม้วน', 'Curled fern tip'),
        0,
        tr('ม้วนแน่นเหมือนยังไม่อยากตื่น', 'Rolled up tight, not ready to wake'),
      ],
      ['moss', tr('ก้อนมอส', 'Clump of moss'), 0, tr('นุ่มจนมันอยากเอามาทำหมอน', 'Soft enough for a pillow')],
      [
        'shroom',
        tr('เห็ดหมวกแดง', 'Red-capped mushroom'),
        0,
        tr('มีพิษ มันฉลาดพอที่จะไม่ชิม', 'Poisonous. A clever bird does not taste it'),
      ],
      ['walnut', tr('เปลือกวอลนัต', 'Walnut shell'), 0, tr('มีคนกินข้างในไปก่อนแล้ว', 'Somebody already ate the inside')],
      [
        'maple',
        tr('ใบเมเปิลแดง', 'Red maple leaf'),
        0,
        tr('แดงกว่าหางของมันนิดเดียว', "Just a little redder than a conure's tail"),
      ],
      ['vine', tr('เถาวัลย์ขด', 'Curly vine'), 0, tr('คาบมาแล้วพันตัวเองอยู่พักหนึ่ง', 'There was some tangling on the way')],
      ['owl', tr('ขนนกฮูก', 'Owl feather'), 1, tr('เบาจนบินแทบไม่มีเสียง', 'So light that it flies without a sound')],
      ['beetle', tr('ปีกด้วงสีรุ้ง', 'Rainbow beetle wing'), 1, tr('เปลี่ยนสีได้เมื่อขยับ', 'It changes colour when it moves')],
      ['chime', tr('กระดิ่งเก่า', 'Old bell'), 1, tr('ดังกริ๊งเบาๆ ตลอดทางกลับ', 'It tinkled softly all the way home')],
      ['amber', tr('อำพัน', 'Amber'), 2, tr('มีแมลงตัวจิ๋วหลับอยู่ข้างใน', 'A tiny insect is asleep inside')],
      ['glow', tr('เห็ดเรืองแสง', 'Glowing mushroom'), 2, tr('สว่างอ่อนๆ ในที่มืด', 'It shines faintly in the dark')],
    ],
    mountain: [
      ['cone', tr('ลูกสน', 'Pine cone'), 0, tr('หนักเอาเรื่อง แต่มันไม่ยอมทิ้ง', 'Very heavy, but never dropped')],
      [
        'gentian',
        tr('ดอกไม้ภูเขาสีน้ำเงิน', 'Blue mountain flower'),
        0,
        tr('บานอยู่ข้างโขดหิน', 'It was growing beside a rock'),
      ],
      ['wool', tr('ขนแกะภูเขา', 'Mountain sheep wool'), 0, tr('ติดอยู่บนพุ่มไม้ อุ่นมาก', 'Caught on a bush. Very warm')],
      ['slate', tr('แผ่นหินชนวน', 'Piece of slate'), 0, tr('บางและเรียบเหมือนกระดาน', 'Thin and flat like a board')],
      ['needle', tr('ช่อใบสน', 'Pine sprig'), 0, tr('หอมเหมือนอากาศหนาว', 'It smells like cold air')],
      ['lichen', tr('ไลเคนสีส้ม', 'Orange lichen'), 0, tr('โตปีละไม่ถึงมิลลิเมตร', 'It grows less than a millimetre a year')],
      [
        'rowan',
        tr('ลูกโรวันแดง', 'Red rowan berries'),
        0,
        tr('นกทั้งภูเขาชอบสิ่งนี้', 'Every bird on the mountain loves these'),
      ],
      ['eagle', tr('ขนนกอินทรี', 'Eagle feather'), 1, tr('เก็บมาตอนเจ้าของไม่อยู่', 'Collected while the owner was away')],
      ['quartz', tr('ผลึกใส', 'Clear crystal'), 1, tr('ส่องแดดแล้วเห็นรุ้ง', 'Hold it to the sun and see a rainbow')],
      ['flag', tr('ธงผืนเล็ก', 'Small flag'), 1, tr('มีคนเคยขึ้นมาถึงตรงนี้', 'Somebody once climbed this high')],
      ['edel', tr('ดอกเอเดลไวส์', 'Edelweiss'), 2, tr('ขึ้นเฉพาะที่สูงมากเท่านั้น', 'It grows only in very high places')],
      [
        'star',
        tr('เศษดาวตก', 'Meteorite piece'),
        2,
        tr('เดินทางมาไกลกว่าใครทั้งหมด', 'It has travelled further than anyone'),
      ],
    ],
  };
  // flowers from seeds: they bloom days after planting, and the name is hidden until then
  const PLANTS = {
    sun: [tr('ทานตะวัน', 'Sunflower'), 5, 3],
    daisy: [tr('เดซี่', 'Daisy'), 4, 3],
    cosmos: [tr('คอสมอส', 'Cosmos'), 5, 3],
    poppy: [tr('ป๊อปปี้', 'Poppy'), 5, 3],
    mari: [tr('ดาวเรือง', 'Marigold'), 4, 3],
    tulip: [tr('ทิวลิป', 'Tulip'), 6, 2],
    lav: [tr('ลาเวนเดอร์', 'Lavender'), 6, 2],
    bell: [tr('บลูเบลล์', 'Bluebell'), 5, 2],
    hib: [tr('ชบา', 'Hibiscus'), 6, 2],
    orchid: [tr('กล้วยไม้ฟ้า', 'Blue orchid'), 7, 1],
  };
  // lines under photos, and stories for coming home with nothing. {n} is the bird's name
  const LINES = {
    yard: [
      tr('{n} เกาะมองแปลงดอกไม้อยู่นาน', '{n} watched the flower bed for a long time'),
      tr('{n} นั่งดูผีเสื้อบินผ่านรั้ว', '{n} saw butterflies cross the fence'),
      tr('{n} หยุดพักตรงที่แดดอุ่นพอดี', '{n} stopped where the sun was just right'),
      tr('{n} ฟังเสียงนกกระจอกคุยกัน', '{n} listened to the sparrows talking'),
      tr('{n} หันมามองทางบ้านอยู่หลายครั้ง', '{n} looked back towards home several times'),
    ],
    orchard: [
      tr('{n} เลือกกิ่งที่เห็นแอปเปิลชัดที่สุด', '{n} picked the branch with the best view of the apples'),
      tr('{n} นั่งอยู่กลางกลิ่นผลไม้สุก', '{n} sat surrounded by the smell of ripe fruit'),
      tr('{n} มองผึ้งบินไปมาระหว่างต้นไม้', '{n} watched the bees go from tree to tree'),
      tr('{n} ขึ้นมาพักบนกิ่งใต้ร่มใบ', '{n} rested on a branch under the leaves'),
      tr('{n} ทำท่าเหมือนสวนนี้เป็นของมัน', '{n} behaved like the owner of this orchard'),
    ],
    river: [
      tr('{n} นั่งดูปลาว่ายผ่านไปทีละตัว', '{n} watched the fish swim by, one at a time'),
      tr('{n} ฟังเสียงน้ำไหลจนเกือบหลับ', '{n} listened to the water and almost fell asleep'),
      tr('{n} มองแมลงปอบินเฉียดผิวน้ำ', '{n} watched a dragonfly skim the water'),
      tr('{n} พักตรงที่ลมพัดเย็นสบาย', '{n} rested in a pleasant cool breeze'),
      tr('{n} จ้องเงาตัวเองในน้ำอยู่พักใหญ่', '{n} studied a familiar face in the water'),
    ],
    forest: [
      tr('{n} นั่งฟังเสียงนกฮูกที่ยังไม่นอน', '{n} listened to an owl that was still awake'),
      tr('{n} พักใต้ร่มไม้ แสงลอดลงมาพอดีตัว', '{n} rested in the shade, in one small patch of light'),
      tr('{n} มองกระรอกวิ่งขึ้นลงต้นไม้', '{n} watched a squirrel run up and down a tree'),
      tr('{n} ยืดปีกหลังจากบินลอดกิ่งไม้มาไกล', '{n} had a good stretch after a long flight between the trees'),
      tr('{n} ทำตัวกลมกลืนกับใบไม้ และเกือบสำเร็จ', '{n} tried to look like a leaf, and almost managed it'),
    ],
    mountain: [
      tr('{n} เกาะอยู่เหนือทุ่งดอกไม้บนเขา', '{n} perched above a meadow on the mountain'),
      tr('{n} พักหายใจ มองยอดเขาที่มีหิมะ', '{n} took a breath and looked at the snowy peak'),
      tr('{n} ร้องออกไป แล้วภูเขาร้องตอบ', '{n} called out, and the mountain answered'),
      tr('{n} กางปีกรับลมเย็นบนที่สูง', '{n} opened both wings to the cool mountain wind'),
      tr('{n} มองลงไปข้างล่าง หาหลังคาบ้านของเรา', '{n} looked down and searched for your roof'),
    ],
  };
  const TALES = {
    yard: [
      tr(
        '{n} โดนกระรอกไล่ออกจากรั้ว เลยกลับมาแต่ตัว',
        '{n} was chased off the fence by a squirrel and came home with nothing',
      ),
      tr('{n} เก็บของมาได้ชิ้นหนึ่ง แล้วทำตกระหว่างทาง', '{n} found something nice, then dropped it on the way'),
      tr('{n} มัวแต่จ้องเงาตัวเองในหน้าต่าง จนหมดเวลา', '{n} stared at a bird in a window until time was up'),
      tr('{n} ทะเลาะกับใบไม้ที่ปลิวตามมา และแพ้', '{n} had a fight with a passing leaf, and lost'),
    ],
    orchard: [
      tr('{n} เจอแอปเปิลลูกใหญ่กว่าตัว คาบกลับมาไม่ไหว', '{n} found an apple bigger than a conure. It is still there'),
      tr('{n} แอบกินจนอิ่ม ลืมไปว่าต้องเอาอะไรมาฝาก', '{n} ate until full and forgot to bring anything back'),
      tr('{n} เล่นซ่อนหากับนกตัวอื่น แล้วไม่มีใครหาเจอ', '{n} played hide and seek with other birds. Nobody came looking'),
      tr('{n} ตามผึ้งไปไกล กลับมาพร้อมเรื่องเล่าอย่างเดียว', '{n} followed a bee a long way and came home with only a story'),
    ],
    river: [
      tr('{n} เก็บหินสวยมาได้ แล้วทำหล่นน้ำดังจ๋อม', '{n} found a pretty stone, then dropped it in the water. Plop'),
      tr('{n} โดนกบกระโดดใส่ ตกใจจนลืมของฝาก', '{n} was surprised by a jumping frog and forgot the present'),
      tr('{n} พยายามคุยกับเป็ด แต่คุยกันไม่รู้เรื่อง', '{n} tried talking to a duck. Neither understood the other'),
      tr('{n} เฝ้ารอปลาตัวใหญ่ทั้งเที่ยว แล้วมันไม่โผล่มาเลย', '{n} waited the whole trip for a big fish that never came'),
    ],
    forest: [
      tr('{n} หลงทางอยู่นิดหนึ่ง แต่ไม่ยอมรับ', '{n} got slightly lost, but will not admit it'),
      tr('{n} แลกของฝากกับกระรอก แล้วโดนโกง', '{n} traded the present with a squirrel, and was cheated'),
      tr('{n} ได้ยินเสียงแปลกๆ เลยรีบกลับก่อน', '{n} heard a strange noise and came home early'),
      tr('{n} เก็บใบไม้มาเต็มปาก พอร้องทักเราก็ร่วงหมด', '{n} brought a beakful of leaves, said hello, and dropped them all'),
    ],
    mountain: [
      tr('{n} บินฝ่าลมแรงจนของฝากปลิวหายไป', '{n} flew through strong wind and the present blew away'),
      tr('{n} มัวแต่คุยกับเสียงสะท้อนของตัวเอง', '{n} was too busy talking to the echo'),
      tr(
        '{n} เจอกองหิมะบนยอดเขา เลยเล่นจนลืมทุกอย่าง',
        '{n} found snow on the peak and played until everything else was forgotten',
      ),
      tr('{n} ชวนนกอินทรีคุย นกอินทรีไม่ตอบ', '{n} tried to chat with an eagle. The eagle did not reply'),
    ],
  };
  // A photo must fit the sky. FAIR: lines about sun, flowers or insects, not used in storm, snow or great cold. DAYLIT: not used near dusk. BEES: stories with insects. The numbers are positions in LINES or TALES
  const FAIR = { yard: [0, 1, 2], orchard: [0, 1, 2], river: [2, 3, 4], forest: [1, 2], mountain: [0, 3] },
    DAYLIT = { yard: [1, 2], orchard: [2], river: [2], forest: [1, 2] },
    BEES = { orchard: [3] },
    DUSK = 17.75;
  // lines for each kind of sky, usable anywhere. Stored as sky x 10 + position. Sky 1 storm, 2 snow, 3 great cold, 4 near dusk
  const SKIES = {
    1: [
      tr('{n} หลบฝนใต้ใบไม้ใบใหญ่ รอให้ลมเบาลง', '{n} sheltered under a big leaf and waited for the wind to drop'),
      tr('{n} สะบัดน้ำฝนออกจากปีก แล้วบินต่อ', '{n} shook the rain off both wings and flew on'),
      tr('{n} เกาะกิ่งแน่นตอนลมแรง ไม่ยอมปล่อย', '{n} held the branch tight in the wind and would not let go'),
    ],
    2: [
      tr('{n} จ้องเกล็ดหิมะที่ตกลงบนปีก', '{n} stared at a snowflake on one wing'),
      tr('{n} พองขนกลมดิ๊กอยู่กลางหิมะ', '{n} fluffed up into a ball in the middle of the snow'),
      tr('{n} ชิมหิมะไปหนึ่งคำ แล้วทำหน้างง', '{n} tasted the snow and looked confused'),
    ],
    3: [
      tr('{n} พองขนสู้ลมหนาว ตัวกลมเป็นลูกบอล', '{n} fluffed up against the cold, as round as a ball'),
      tr('{n} ซุกขาไว้ใต้ขนทีละข้าง', '{n} warmed one foot at a time under soft feathers'),
      tr('{n} มองลมหายใจตัวเองกลายเป็นควันขาว', '{n} watched each breath turn into white mist'),
    ],
    4: [
      tr('{n} มองท้องฟ้าเปลี่ยนสีก่อนค่ำ', '{n} watched the sky change colour before dark'),
      tr('{n} ฟังเสียงจิ้งหรีดเริ่มร้อง', '{n} heard the first crickets of the evening'),
      tr('{n} เห็นดาวดวงแรกของคืนนี้', '{n} saw the first star of the night'),
    ],
  };
  const FEEL = {
    hot: tr('ดูตื่นเต้น', 'looks excited'),
    calm: tr('ดูสบายใจ', 'looks relaxed'),
    shy: tr('ดูกังวลนิดๆ', 'looks a little nervous'),
  };

  const all = Object.values(FINDS).flat(),
    find = (id) => all.find((x) => x[0] === id),
    place = (id) => PLACES.find((p) => p.id === id);
  const rand = (n) => {
      let t = ((n >>> 0) + 0x6d2b79f5) | 0;
      t = Math.imul(t ^ (t >>> 15), 1 | t);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    stream = (n) => {
      let i = 0;
      return () => rand(n + ++i * 7919);
    };
  const loves = (b) => PLACES[Math.floor(rand(b.seed * 13 + 5) * PLACES.length)].id; // the favourite place belongs to the bird and is never told to the player

  // rows: photos [time, bird, place, angle, line, find, age, sky: 0 normal, 1 storm, 2 snow, 3 great cold], kept short because the account is limited to 256 KB. who: what the bird looked like, kept even after it dies
  function setup(f, now) {
    if (!f.trip)
      f.trip = {
        v: 1,
        since: now,
        owed: f.work ? Math.min(OWED, f.work.log.filter((l) => l[2]).length + (f.work.old ? f.work.old[0] : 0)) : 0,
        got: {},
        show: [],
        rows: [],
        who: {},
        seeds: [],
        plants: [],
        news: [],
        home: '',
        n: 0,
      };
    f.birds.forEach((b) => {
      if (!b.trips) b.trips = { n: 0, last: '' };
    });
    const r = f.work && f.work.run;
    if (r && r.trip) {
      r.trips = [{ i: 0, ...r.trip }];
      delete r.trip;
    }
    return f.trip; // sessions started before lengths could be chosen
  }
  const own = (b) => b.trips || (b.trips = { n: 0, last: '' });
  const open = (b) => PLACES.slice(0, LIVE).filter((p) => ((b.trips || {}).n || 0) >= p.need);
  const cost = (b, p) => p.cost * (1 - 0.4 * Math.min(1, ((b.trips || {}).n || 0) / 120)); // the more it flies, the stronger the wings: up to four tenths less energy
  const resting = (f, now) => f.trip.home === L.dayKey(now);

  // Why it cannot go, or empty if it can. Every trip is 30 minutes, however long the session is
  function why(f, b, now) {
    if (!b || b.empty || b.dead || !b.hatched) return 'egg';
    if (L.grow(b, now) < 1) return 'young';
    if (b.sick || b.low) return 'sick';
    if (resting(f, now)) return 'home';
    if (L.isNight(now) || L.isNight(now + LEG)) return 'night';
    if (b.bar.food < 20 || b.bar.water < 14) return 'hungry';
    if (b.wet > 0.3) return 'wet';
    return open(b).some((p) => b.bar.energy - cost(b, p) >= 15) ? '' : 'tired';
  }
  // courage 0-1: energy matters most, then trust, then mood and health. Storms make it careful
  const nerve = (b, storm) =>
    clamp(
      (0.4 * b.bar.energy + 0.3 * b.trust + 0.15 * b.bar.mood + 0.15 * b.bar.health) / 100 - (storm ? 0.3 : 0),
      0,
      1,
    );
  function odds(b, storm, list = open(b)) {
    const t = 4 * clamp((nerve(b, storm) - 0.3) / 0.6, 0, 1),
      fav = loves(b),
      last = (b.trips || {}).last,
      w = list.map((p) => {
        const d = PLACES.indexOf(p);
        return b.bar.energy - cost(b, p) < 15
          ? 0
          : Math.exp(-((d - t) ** 2) / 2.42) * (p.id === fav ? 1.6 : 1) * (p.id === last ? 0.6 : 1) + 0.03;
      }),
      s = w.reduce((a, x) => a + x, 0);
    return list.map((p, i) => [p.id, s ? w[i] / s : 0]);
  }
  // A copy of the bird for trying time ahead. Things shared by the home are attached in a way that JSON does not see, so each field is copied
  const twin = (b) => {
    const c = {};
    for (const k of Object.getOwnPropertyNames(b))
      if (k !== 'work' && b[k] !== undefined) c[k] = JSON.parse(JSON.stringify(b[k]));
    return c;
  };
  // how many half hours of a min-minute session are still light enough, starting from half hour from
  const slots = (now, min, from = 0) => {
    let n = 0;
    for (let i = from; (i + 1) * 30 <= min; i++) if (!L.isNight(now + i * LEG) && !L.isNight(now + (i + 1) * LEG)) n++;
    return n;
  };
  // Departure: every full 30 minutes is one trip. Places and results of all trips are decided at the start and stored with the session, so reopening the game changes nothing
  // Moves the copy forward step by step to see whether it can still go. If not, it stays home for that half hour. sky(t): the weather then (a name in Sky.KIND, or true for a storm), air: effect of the room
  function leave(f, b, run, sky, R = Math.random, air = null) {
    const c = twin(b),
      cage = f.cage && twin(f.cage),
      trips = [];
    for (let i = 0; (i + 1) * LEG <= run.end - run.at; i++) {
      const at = run.at + i * LEG,
        ok = !why(f, c, at),
        k = typeof sky === 'function' ? sky(at) : sky,
        bad = ok && (k === true || k === 'storm');
      let to = 'yard';
      if (ok) {
        const seed = Math.floor(R() * 1e9),
          n = nerve(c, bad);
        let x = stream(seed)();
        for (const [id, p] of odds(c, bad)) {
          if (p <= 0) continue;
          to = id;
          if ((x -= p) < 0) break;
        }
        trips.push({
          i,
          b: b.id,
          to,
          seed,
          storm: bad ? 1 : 0,
          sky: bad ? 1 : { snow: 2, cold: 3 }[k] || 0,
          feel: bad || n < 0.5 ? 'shy' : n > 0.72 ? 'hot' : 'calm',
        });
      }
      L.advance(c, at + LEG, cage, air);
      if (ok) tire(c, to, bad, 1);
    }
    if (trips.length) run.trips = trips;
    return trips;
  }
  // what one trip does to the bird: tired, happy, and wet in a storm. k: how much tiredness is left after resting
  function tire(b, to, storm, k, wet = 1) {
    const used = cost(b, place(to));
    own(b).n++;
    b.trips.last = to;
    L.add(b, { energy: -(used + (storm ? STORM : 0)) * k, mood: 6, fun: 14 });
    if (storm && wet > 0) b.wet = wet;
  }

  // ---------- Back home ----------
  // Choose the angle and line: remove those that do not fit the sky and time, then take the line seen longest ago (sky lines count across all places), so the four trips of a 120-minute session never repeat. If a line returns, use the other angle
  function scene(T, to, sky, hour, tale, r) {
    const late = hour >= DUSK,
      no = [sky ? (tale ? BEES : FAIR) : {}, late ? (tale ? BEES : DAYLIT) : {}].flatMap((x) => x[to] || []),
      k = sky || (late ? 4 : 0);
    const l = (tale ? TALES : LINES)[to]
      .map((_, i) => i)
      .filter((i) => !no.includes(i))
      .concat(tale || !k ? [] : SKIES[k].map((_, i) => k * 10 + i));
    const same = (i) => (x) => x[4] === i && !x[5] === tale && (i >= 10 || x[2] === to),
      ago = (i) => T.rows.findLastIndex(same(i)),
      pool = l.map((i) => [ago(i), i]).sort((a, b) => a[0] - b[0]),
      n = Math.max(2, pool.filter((x) => x[0] < 0).length);
    const i = pool[Math.floor(r() * n)][1],
      any = Math.floor(r() * PICS),
      was = T.rows.filter((x) => x[4] === i && x[2] === to && !x[5] === tale).pop();
    return [was ? (was[3] + 1) % PICS : any, i];
  }
  // one full half hour: always counts towards a seed. If a bird was out, bring it home with its find
  function land(f, run, now) {
    const T = f.trip,
      q = run.trip,
      b = q && f.birds.find((x) => x.id === q.b);
    T.owed++;
    if (!b || b.dead) return null;
    const r = stream(q.seed + 17),
      ago = Math.max(0, now - run.end) / H,
      before = open(b).length;
    tire(b, q.to, q.storm, clamp(1 - ago / 8, 0, 1), 1 - ago * 2);
    T.n++;
    const fresh = open(b)[before]; // the game was closed for a long time: the bird is dry and rested already
    let id = '',
      x = r();
    const pick = (k) => {
      const l = FINDS[q.to].filter((y) => y[2] === k),
        s = l.filter((y) => !T.got[y[0]]),
        a = s.length && r() < 0.5 ? s : l;
      return a[Math.floor(r() * a.length)][0];
    }; // half of the time, choose something not found yet
    if (T.owed >= OWED) id = 'seed';
    else if (x < 1 / 30) id = pick(2);
    else if (x < 1 / 30 + 0.2) id = pick(1);
    else if (x < 0.35) id = 'seed';
    else if (x < 0.43) id = '';
    else id = pick(0);
    if (id === 'seed') {
      T.owed = 0;
      T.seeds.push(sprout(f, r));
    } else if (id) {
      const g = T.got[id] || (T.got[id] = [run.end, 0, b.id]);
      g[1]++;
    }
    const sky = q.sky || q.storm || 0,
      row = [
        run.end,
        b.id,
        q.to,
        ...scene(T, q.to, sky, L.hourOf(run.end - LEG / 2), !id, r),
        id,
        +L.grow(b, run.end).toFixed(2),
        sky,
      ];
    T.who[b.id] = [b.name, b.skin, b.seed];
    T.rows.push(row);
    if (T.rows.length > KEEP) T.rows.shift();
    T.news = T.news.concat(run.end).slice(-20);
    if (fresh) (T.far || (T.far = [])).push([b.id, fresh.id]);
    return row;
  }
  // kinds of seed never seen before are three times more likely
  function sprout(f, r) {
    const T = f.trip,
      had = new Set(T.plants.map((p) => p[0]).concat(T.seeds)),
      l = Object.entries(PLANTS).map(([k, p]) => [k, p[2] * (had.has(k) ? 1 : 3)]);
    let x = r() * l.reduce((a, y) => a + y[1], 0);
    for (const [k, w] of l) if ((x -= w) < 0) return k;
    return 'daisy';
  }
  const line = (f, row) =>
    (
      (row[4] >= 10 ? (SKIES[(row[4] / 10) | 0] || [])[row[4] % 10] : (row[5] ? LINES : TALES)[row[2]][row[4]]) || ''
    ).replace('{n}', (f.trip.who[row[1]] || [])[0] || tr('นก', 'Birdie'));
  const news = (f) => f.trip.rows.filter((r) => f.trip.news.includes(r[0])),
    seen = (f) => {
      f.trip.news = [];
      const a = f.trip.far || [];
      f.trip.far = [];
      return a;
    };

  // ---------- Garden ----------
  function plant(f, now) {
    const k = f.trip.seeds.shift();
    if (!k) return false;
    f.trip.plants.push([k, now]);
    return true;
  }
  const grown = (p, now) => clamp((now - p[1]) / (PLANTS[p[0]][1] * DAY), 0, 1),
    bloom = (p, now) => grown(p, now) >= 1;
  const stage = (p, now) => {
    const g = grown(p, now);
    return g >= 1 ? 3 : g >= 0.6 ? 2 : g >= 0.2 ? 1 : 0;
  }; // 0 just planted, 1 seedling, 2 bud, 3 in bloom
  function display(f, id) {
    const s = f.trip.show,
      i = s.indexOf(id);
    if (i >= 0) s.splice(i, 1);
    else if (f.trip.got[id] && find(id)) {
      s.push(id);
      if (s.length > SHOW) s.shift();
    }
    return s.includes(id);
  }

  // Two devices went separate ways: trips that ended in a but are unknown to b move with the sessions that Work.carry just moved. times: the end of each half hour. Stopped sessions only know their time to the minute
  function carry(a, b, times) {
    if (!a.trip || !b.trip) return 0;
    let n = 0;
    for (const t of times) {
      b.trip.owed++;
      const row = a.trip.rows.find((r) => Math.abs(r[0] - t) < 2 * MIN),
        bird = row && b.birds.find((x) => x.id === row[1]);
      if (!row || b.trip.rows.some((r) => r[0] === row[0])) continue;
      b.trip.rows.push(row);
      b.trip.who[row[1]] = a.trip.who[row[1]];
      b.trip.n++;
      if (bird) {
        own(bird).n++;
        bird.trips.last = row[2];
      }
      if (a.trip.news.includes(row[0])) b.trip.news.push(row[0]);
      n++;
      if (row[5] === 'seed') {
        b.trip.owed = 0;
        const k = a.trip.seeds[a.trip.seeds.length - 1] || (a.trip.plants[a.trip.plants.length - 1] || [])[0];
        if (k) b.trip.seeds.push(k);
      } else if (row[5]) {
        const g = b.trip.got[row[5]] || (b.trip.got[row[5]] = [t, 0, row[1]]);
        g[1]++;
      }
    }
    if (n) b.trip.rows.sort((x, y) => x[0] - y[0]);
    return n;
  }
  return {
    PLACES,
    LIVE,
    PICS,
    FINDS,
    PLANTS,
    LINES,
    TALES,
    FAIR,
    DAYLIT,
    SKIES,
    DUSK,
    FEEL,
    OWED,
    SHOW,
    STORM,
    WARM,
    MIN,
    LEG,
    slots,
    find,
    place,
    loves,
    setup,
    open,
    cost,
    resting,
    why,
    nerve,
    odds,
    leave,
    land,
    line,
    news,
    seen,
    plant,
    grown,
    bloom,
    stage,
    display,
    carry,
  };
})();
if (typeof module !== 'undefined') module.exports = Trip;
