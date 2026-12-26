/* ---- data/looks.js ---- */
/* =====================================================================
   LOOKS — the finished pictures behind "Build your own".
   Each entry is one whole picture of one finished arrangement: either a
   photograph of the shop's own work (real: true) or an illustration
   (real: false, always labelled on the page). Nothing is assembled from
   parts, and a shape or tone is offered only where a picture exists.
   To add a look: put the picture in img/, name it in images.js (or in the
   list below) and add one line here.
   ===================================================================== */
(function () {
  /* the first, tiny version of each, shown while the picture arrives */
  const SOFT = {"concept-red-roses-cream":"data:image/webp;base64,UklGRoQAAABXRUJQVlA4IHgAAABQBACdASoUABQAPu1qrVCppaQiqAqpMB2JYwCxH0LBqBY+6ZSNr4RJElgAAP7qj9RhV6cGD8OJ66Ywhs0etdTd6MOxVyQ6Hz5cwlXNIWrbflhsDrOa3EAUlzHBknHME77NBRKAbAIhUrxDgBZhI2TpMzaBbNSAAAA=","concepts/florist-bouquet":"data:image/webp;base64,UklGRoYAAABXRUJQVlA4IHoAAADwBACdASoUABQAPu1qqlEppaOiqAqpMB2JZQC3uA9o/TI2cYiqEPeKRU2QvlORkAAA/udBRY7juV26VKfcZj8GOzQeB3NLV22ioHnwS8lt0ArTMC0Sl6G66RjIxVr6KtAl1vhxaH5CTxRXHLjl0wQiQTARYbMAMoAAAA==","concepts/blue-white-box":"data:image/webp;base64,UklGRooAAABXRUJQVlA4IH4AAABQBACdASoUABQAPu1mqk8ppaOiKA1RMB2JZQDA3A+CTaTy3hmq5HjBpbXYAP7e7H3kC4qHs3wzFXrYCgojgbSjEu9v4jz43WJ8F5Z454jDKWM5saKyNxL0Ka+pZtSYpt0imFM+7kkBK7P9RJSt56+gabu6OZxpkGEwYF0AAAA=","concepts/bridal-white":"data:image/webp;base64,UklGRpIAAABXRUJQVlA4IIYAAACQBACdASoUABQAPu1oqVAppaOiqA1RMB2JZQDBzA06gys5zBJP6Xca95ay0AAA/udAqgXI3zhZycTboN5kuNcApJmlgDQ4WBXmRxLCyF9qw0y53VkTanTVZOyLEBowJYii4pAjqYy+mVgAOpUBxmdf+X2pklazmAWzZGS/WdCyTpbWvZqAAA==","concepts/jasmine-garland":"data:image/webp;base64,UklGRlgAAABXRUJQVlA4IEwAAABwAwCdASoUABQAPu1krE+ppSQjMBgIATAdiWUAuKgXNCCLcIAA/u6f6fYfzF7MUkQTEP5ur2Hecs4nX5J9cqGyOwQDT+tXwVRQAAAA","concepts/money-rose":"data:image/webp;base64,UklGRqoAAABXRUJQVlA4IJ4AAACwBACdASoUABQAPu1qqFAppaOjKA1RMB2JYwC/OYv+ZE7HkB8yttiHVjrl3wEAAP7e7H3OKKil/DD3FUD9pSXQYku3dWR/xQ6H6oWFkAFHGn4ylsAE4B67g4XHM/B7KW3TOyzXNJrwlpkorlfG9Tucg6Nwntce7LngrTozVrxofg4YT6a9pQZpj/uzIkY3fhhznZsVD9fcO0pnyAAAAA==","concepts/pastel-wreath":"data:image/webp;base64,UklGRoQAAABXRUJQVlA4IHgAAABQBACdASoUABQAPu1qq1EppaOiqAqpMB2JYwCw7BBWY/kDL1txAjvHYwYwAP7Tlm3/Rjv7HwYUS0TiVrRwWaYS7A/ByA1RLz1Bk7VeaNVzvRF7KyUPJYcteslaJFsunE8plnCQGXWK3/PhfuCMkdhYNsrV2gtvwAA=","concepts/white-green-basket":"data:image/webp;base64,UklGRp4AAABXRUJQVlA4IJIAAADQBACdASoUABQAPu1ur1IppiQiqAgBMB2JZQDG9YvWcDy6AaIddTVQUM9mtRlwAAD+6nr8ILXePWXltrc9uFErCb207IKnICduN3prgxPOmyKjjRBXWuW6mzkVo0IhnyomfM5fztDdg59ILOpc1nOc57N8JDMZetB2y5ZOBEWrKk0Q8uhZWEgGZAPBYkNKZLqAAA=="};
  const pic = (name, w, h, th, en) => ({ w, h, alt_th: th, alt_en: en, src: '/Little-House-Flower/img/' + name + '-1200.webp', lqip: SOFT[name], srcset: '/Little-House-Flower/img/' + name + '-640.webp 640w, img/' + name + '-1200.webp 1200w, img/' + name + '-2000.webp 2000w' });
  Object.assign(window.__LHF_IMAGES, {
    look_red_cream: pic('concept-red-roses-cream', 1200, 1200, 'ภาพตัวอย่าง: ช่อกุหลาบแดงในกระดาษครีม', 'Illustration: red roses in cream paper'),
    look_pink: pic('concepts/florist-bouquet', 1200, 1200, 'ภาพตัวอย่าง: ช่อกุหลาบชมพูและไลเซนทัสขาว', 'Illustration: pink roses and white lisianthus'),
    look_blue_box: pic('concepts/blue-white-box', 1200, 1200, 'ภาพตัวอย่าง: กล่องไฮเดรนเยียฟ้าและกุหลาบขาว', 'Illustration: blue hydrangea and white roses in a round box'),
    look_bridal: pic('concepts/bridal-white', 1200, 1200, 'ภาพตัวอย่าง: ช่อเจ้าสาวโทนขาว', 'Illustration: white bridal bouquet'),
    look_garland: pic('concepts/jasmine-garland', 1200, 1200, 'ภาพตัวอย่าง: พวงมาลัยมะลิ', 'Illustration: jasmine garland'),
    look_money: pic('concepts/money-rose', 1200, 1200, 'ภาพตัวอย่าง: ช่อธนบัตรกับกุหลาบแดง', 'Illustration: red roses with folded paper fans for banknotes'),
    look_wreath: pic('concepts/pastel-wreath', 1200, 1200, 'ภาพตัวอย่าง: พวงหรีดโทนชมพูขาว', 'Illustration: pink and white wreath'),
    look_basket: pic('concepts/white-green-basket', 1200, 1200, 'ภาพตัวอย่าง: กระเช้ากุหลาบขาว', 'Illustration: white roses in a wicker basket'),
  });

  const shapes = [
    { id: 'bouquet', th: 'ช่อดอกไม้', en: 'Bouquet' },
    { id: 'box', th: 'กล่องดอกไม้', en: 'Flower box' },
    { id: 'basket', th: 'กระเช้า', en: 'Basket' },
    { id: 'money', th: 'ช่อธนบัตร', en: 'Money bouquet' },
    { id: 'wedding', th: 'ช่อเจ้าสาว', en: 'Bridal bouquet' },
    { id: 'garland', th: 'พวงมาลัย', en: 'Garland' },
    { id: 'wreath', th: 'พวงหรีด', en: 'Wreath' },
  ];
  /* swatch: the colours seen in the picture. product: the shop's own design it shows. */
  const looks = [
    { id: 'red-black', shape: 'bouquet', image: 'red_black', real: true, product: 'red-black', th: 'แดงห่อดำ', en: 'Red in black', swatch: ['#9F1027', '#1F1B1C'], tone: 'red' },
    { id: 'red-cream', shape: 'bouquet', image: 'look_red_cream', real: false, th: 'แดงห่อครีม', en: 'Red in cream', swatch: ['#B3122B', '#EFE3D2'], tone: 'red' },
    { id: 'red-crown', shape: 'bouquet', image: 'red_crown', real: true, product: 'red-crown', th: 'แดงช่อใหญ่', en: 'Red, extra full', swatch: ['#B3122B', '#1F1B1C'], tone: 'red' },
    { id: 'white-rose', shape: 'bouquet', image: 'white_rose', real: true, product: 'white-rose', th: 'กุหลาบขาว', en: 'White roses', swatch: ['#F8F7F2', '#7C8C74'], tone: 'white' },
    { id: 'white-lily', shape: 'bouquet', image: 'lily_lisianthus', real: true, product: 'lily-lisianthus', th: 'ลิลลี่ขาว', en: 'White lilies', swatch: ['#FBFAF4', '#A9B88B'], tone: 'white' },
    { id: 'pink', shape: 'bouquet', image: 'look_pink', real: false, th: 'ชมพูขาว', en: 'Pink and white', swatch: ['#E9A3AE', '#FBF6F0'], tone: 'pink' },
    { id: 'pastel', shape: 'bouquet', image: 'promo_bouquets', real: true, product: 'bouquet-890', th: 'พาสเทลรวม', en: 'Mixed pastels', swatch: ['#F3B7C2', '#C9B6E4'], tone: 'pastel' },
    { id: 'kitty', shape: 'bouquet', image: 'kitty', real: true, product: 'kitty', th: 'ช่อตัวการ์ตูน', en: 'Character bouquet', swatch: ['#F6C6D0', '#D81E6A'], tone: 'pink' },
    { id: 'box-blue', shape: 'box', image: 'box_congrats', real: true, product: 'box-congratulations', th: 'ฟ้าขาว', en: 'Blue and white', swatch: ['#8FB4DB', '#FBFAF6'], tone: 'blue' },
    { id: 'box-sun', shape: 'box', image: 'basket_boxset', real: true, product: 'basket-boxset', th: 'ทานตะวัน', en: 'Sunflowers', swatch: ['#F0B21C', '#FBFAF6'], tone: 'yellow' },
    { id: 'box-hydrangea', shape: 'box', image: 'look_blue_box', real: false, th: 'ไฮเดรนเยียฟ้า', en: 'Blue hydrangea', swatch: ['#86A5DC', '#C7D8EC'], tone: 'blue' },
    { id: 'basket-green', shape: 'basket', image: 'flowers_basket', real: true, product: 'flowers-basket', th: 'ขาวเขียว', en: 'White and green', swatch: ['#FBFAF4', '#B7CE63'], tone: 'white' },
    { id: 'basket-white', shape: 'basket', image: 'look_basket', real: false, th: 'ขาวล้วน', en: 'All white', swatch: ['#FCFAF6', '#EDE4D6'], tone: 'white' },
    { id: 'money-red', shape: 'money', image: 'look_money', real: false, product: 'money-bouquet', th: 'กุหลาบแดง', en: 'Red roses', swatch: ['#B3122B', '#EFE3D2'], tone: 'red' },
    { id: 'bridal-white', shape: 'wedding', image: 'look_bridal', real: false, product: 'wedding-bouquet', th: 'ขาวครีม', en: 'White and cream', swatch: ['#FCFAF6', '#EDE4D6'], tone: 'white' },
    { id: 'garland-white', shape: 'garland', image: 'look_garland', real: false, th: 'มะลิขาว', en: 'White jasmine', swatch: ['#FBF8EC', '#DCE3C4'], tone: 'white' },
    { id: 'wreath-soft', shape: 'wreath', image: 'wreath', real: true, product: 'wreath', th: 'ชมพูพีชม่วง', en: 'Pink, peach and lilac', swatch: ['#EBA9A9', '#C9B0D2'], tone: 'pastel' },
    { id: 'wreath-pink', shape: 'wreath', image: 'look_wreath', real: false, th: 'ชมพูขาว', en: 'Pink and white', swatch: ['#EE9FAF', '#FCFAF6'], tone: 'pink' },
  ];
  const byId = (id) => looks.find((l) => l.id === id) || null;
  const forShape = (s) => looks.filter((l) => l.shape === s);
  const forProduct = (pid) => looks.find((l) => l.product === pid) || null;
  const shape = (id) => shapes.find((s) => s.id === id) || null;
  LHF.looks = { shapes, looks, byId, forShape, forProduct, shape };
})();
