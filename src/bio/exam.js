// Short tests at the end of the biology laboratories. Written by us in the style of YKS, not taken from ÖSYM.
// The first option is the right one; the bench shuffles them. Every right option reads well alone in Defterim.
export const EXAM = {
  division: [
    {
      stem: 'Bir kök ucunda 200 hücre sayılıyor: 160’ı interfaz, 20’si profaz, 8’i metafaz, 4’ü anafaz, 8’i telofaz evresinde. Hücre döngüsü 20 saat sürdüğüne göre metafaz yaklaşık ne kadar sürer?',
      options: ['Metafaz yaklaşık 48 dakika sürer', 'Metafaz yaklaşık 8 dakika sürer', 'Metafaz yaklaşık 96 dakika sürer', 'Metafaz yaklaşık 24 dakika sürer', 'Metafaz yaklaşık 160 dakika sürer'],
      why: ['Doğru! 8 / 200 = 0,04. 20 saat 1200 dakikadır; 1200 × 0,04 = 48.', '8, hücre sayısı. Süre için onu payına çevir.', 'Pay iki kat büyük alınmış. 8’i 200’e böl.', 'Bu, anafazın süresi: orada 4 hücre var.', '160, interfazdaki hücre sayısı.'],
      recap: 'Önce evredeki hücrelerin toplam içindeki payını bul. Sonra döngünün süresini dakikaya çevirip bu payla çarp.'
    },
    {
      stem: 'İğ ipliklerinin kısalmasını engelleyen bir madde, bölünen hücrelere veriliyor. Hücrelerde aşağıdakilerden hangisi beklenir?',
      options: ['Kardeş kromatitler ayrılamaz, hücre metafazda kalır', 'DNA kopyalanamaz, hücre interfazda kalır', 'Homolog kromozomlar parça değiştirir', 'Kromozom sayısı yarıya iner', 'Çekirdek zarı metafazda yeniden oluşur'],
      why: ['Doğru! Kromatitleri kutuplara çeken, kısalan iğ iplikleridir.', 'DNA, iğ iplikleri çalışmadan çok önce kopyalanır.', 'Parça değişimi mayozda olur ve iplik gerektirmez.', 'Sayının yarıya inmesi mayozun sonucudur.', 'Zar telofazda oluşur; hücre oraya geçemez.'],
      recap: 'İplikler çalışan halatlardır. Halat kısalmazsa uçlarına bağlı kopyalar nereye gidebilir?'
    },
    {
      stem: '2n = 12 kromozomlu bir canlıda, mitozla ve mayozla oluşan hücrelerin kromozom sayısı için hangisi doğrudur?',
      options: ['2n = 12 iken mitozda 12, mayozda 6 kromozom olur', 'Mitozda 6, mayozda 12 kromozom olur', 'İkisinde de 12 kromozom olur', 'Mitozda 24, mayozda 12 kromozom olur', 'İkisinde de 6 kromozom olur'],
      why: ['Doğru! Mitoz sayıyı korur, mayoz yarıya indirir.', 'Tam tersi. Deneydeki 8 kromozomlu hücreyi düşün.', 'O zaman döllenmeden sonra sayı 24 olurdu.', 'Kopyalanan DNA iki hücreye paylaşılır; sayı iki katına çıkmaz.', 'Mitozda sayı azalmaz.'],
      recap: 'Deneyde 8 kromozomlu hücreye ne olduğunu hatırla: kök hücresi ile üreme hücresi aynı sayıyı almadı.'
    },
    {
      stem: 'Bölünme evrelerini incelemek için soğanda genellikle kök ucu seçilir, olgun yaprak seçilmez. Bunun nedeni hangisidir?',
      options: ['Kök ucunda hücreler sürekli bölünür', 'Kök ucundaki hücrelerde kromozom sayısı daha fazladır', 'Kök ucundaki hücreler bölünmeyi bırakmıştır', 'Yaprak hücrelerinde çekirdek bulunmaz', 'Kök ucunda mayoz görülür'],
      why: ['Doğru! Kök uzadıkça ucunda yeni hücre oluşur; her evreyi bulma şansı artar.', 'Kök ve yaprak hücrelerinin kromozom sayısı aynıdır.', 'Bırakmış olsalardı metafaz ya da anafaz göremezdin.', 'Yaprak hücresinin de çekirdeği vardır; yalnız seyrek bölünür.', 'Mayoz üreme organlarında olur.'],
      recap: 'Kök ucu durmadan uzar. Uzamak için neye ihtiyacı var? Mikroskopta gördüğün evreleri düşün.'
    }
  ],
  biodiversity: [
    {
      stem: 'K alanında dört türden 25’er birey var. L alanında aynı dört türden 85, 5, 5 ve 5 birey var. Buna göre hangisi doğrudur?',
      options: ['K ile L’nin tür zenginliği eşit, K daha dengeli', 'L daha çeşitlidir, çünkü bir türü çok kalabalıktır', 'K’nin tür zenginliği L’ninkinden fazladır', 'İkisinin çeşitliliği aynıdır, çünkü ikisinde de 100 birey var', 'L’de bir tür olduğu için zenginlik 1’dir'],
      why: ['Doğru! İkisinde de 4 tür var; bireyler K’de eşit dağılmış.', 'Bir türün baskın olması çeşitliliği düşürür.', 'Zenginlik tür sayısıdır: ikisinde de 4.', 'Birey sayısı tek başına çeşitliliği göstermez.', 'L’de dört tür var, üçü az sayıda.'],
      recap: 'İki ayrı şeye bak. Önce kaç farklı tür olduğunu say. Sonra bireylerin türlere nasıl dağıldığını karşılaştır.'
    },
    {
      stem: 'Bir bölgede iki tür sayılıyor: birinden 8, ötekinden 2 birey. Çeşitlilik indeksi 1 − Σp² ile hesaplandığına göre sonuç kaçtır?',
      options: ['8 ve 2 bireyin indeksi 0,32’dir', 'İndeks 0,68’dir', 'İndeks 0,50’dir', 'İndeks 0,20’dir', 'İndeks 0,80’dir'],
      why: ['Doğru! 1 − (0,8² + 0,2²) = 1 − 0,68 = 0,32.', '0,68 payların karelerinin toplamı. Onu 1’den çıkarmayı unutma.', '0,50, iki tür eşit sayıda olsaydı çıkardı.', '0,20, az olan türün payı.', '0,80, çok olan türün payı.'],
      recap: 'Her türün payını bul, karesini al ve topla. En sonda bu toplamı 1’den çıkar.'
    },
    {
      stem: 'Bir araştırmacı ormana 30 gece boyunca 10 fotokapan, çayıra 3 gece boyunca 2 fotokapan koyuyor. Ormanda 9, çayırda 3 tür görüyor. En doğru yorum hangisidir?',
      options: ['Yöntem eşit değil; çayırda görülmemiş türler olabilir', 'Orman çayırdan kesinlikle üç kat zengindir', 'Çayırda yalnız üç tür yaşar', 'Çayırdaki fotokapanlar bozuktur', 'Fotokapan sayısı görülen tür sayısını etkilemez'],
      why: ['Doğru! Adil karşılaştırma için kapan ve gece sayısı aynı olmalı.', 'Ormanda çok daha uzun süre ve çok daha fazla kapanla bakıldı.', 'Görülmemek, yok olmak demek değildir.', 'Üç tür çektiklerine göre çalışıyorlar.', 'Daha çok kapan ve gece, az rastlanan türü görme şansını artırır.'],
      recap: 'Bir saat bakan ile bir ay bakan aynı şeyi görmez. İki yeri karşılaştırırken yalnız yer değişmeli.'
    },
    {
      stem: 'Bir alanda üç türden 10’ar birey yaşıyor. Türlerden biri tamamen yok olursa tür zenginliği ve çeşitlilik indeksi (1 − Σp²) nasıl değişir?',
      options: ['Bir tür yok olunca zenginlik de indeks de azalır', 'Zenginlik azalır, indeks artar', 'Zenginlik değişmez, indeks azalır', 'İkisi de değişmez, çünkü kalanlar eşit sayıda', 'Zenginlik artar, indeks azalır'],
      why: ['Doğru! Zenginlik 3’ten 2’ye, indeks yaklaşık 0,67’den 0,50’ye iner.', 'İndeksi hesapla: 1 − (0,5² + 0,5²) = 0,50; önceden 0,67 idi.', 'Tür sayısı 3 iken 2 oldu.', 'Kalanlar dengeli, ama tür sayısı düştü.', 'Tür kaybolunca zenginlik artmaz.'],
      recap: 'Önce tür sayısını karşılaştır. Sonra payları yeniden yaz: üç eşit pay yerine iki eşit pay var.'
    }
  ],
  photosynthesis: [
    {
      stem: 'Bir su bitkisinin oksijen kabarcıkları önce saf suda, sonra karbonatlı suda sayılıyor. Az ışıkta iki sayı eşit, çok ışıkta karbonatlı suda sayı daha yüksek. Bundan ne çıkar?',
      options: ['Az ışıkta hızı ışık, çok ışıkta karbondioksit sınırlar', 'Karbondioksit her ışıkta hızı aynı oranda artırır', 'Az ışıkta hızı karbondioksit sınırlar', 'Işığın hıza hiç etkisi yoktur', 'Karbondioksit fotosentezi durdurur'],
      why: ['Doğru! Hızı o anda en az olan etken belirler.', 'Az ışıkta iki sayı eşitti; karbonat orada bir şey değiştirmedi.', 'Öyle olsaydı karbonat az ışıkta sayıyı artırırdı.', 'Işık artınca sayılar arttı.', 'Karbonatlı suda sayı yükseldi, düşmedi.'],
      recap: 'Ekmek ile peyniri düşün. Ekleyince sayı artıyorsa eksik olan oydu; artmıyorsa eksik olan başka bir şeydi.'
    },
    {
      stem: 'Küçük bir lamba su bitkisine 40 cm uzaktan 20 cm uzağa getiriliyor. Bitkiye düşen ışık nasıl değişir?',
      options: ['Uzaklık yarıya inince ışık dört katına çıkar', 'Işık iki katına çıkar', 'Işık yarıya iner', 'Işık değişmez', 'Işık sekiz katına çıkar'],
      why: ['Doğru! Işık uzaklığın karesiyle ters orantılıdır: 2² = 4.', 'Uzaklığın kendisi değil, karesi önemli.', 'Yaklaşan lamba daha çok ışık verir.', 'Tabloya bak: 40 cm’de 1×, 20 cm’de kaçtı?', '8 kat için 14 cm’ye kadar yaklaşmak gerekir.'],
      recap: 'Lambanın ışığı uzaklaştıkça hem yana hem yukarı yayılır. Bu yüzden uzaklığın karesine bakılır.'
    },
    {
      stem: 'Kapalı, saydam bir kavanozdaki bitkinin çevresindeki oksijen gündüz artıyor, gece azalıyor. Bunun nedeni hangisidir?',
      options: ['Gündüz fotosentez solunumdan hızlıdır, gece yalnız solunum sürer', 'Bitki yalnız gece solunum yapar', 'Gece fotosentez daha hızlıdır', 'Bitki gündüz hiç oksijen kullanmaz', 'Gece hem fotosentez hem solunum durur'],
      why: ['Doğru! İkisi gündüz birlikte sürer; gece ışık olmadığı için yalnız solunum kalır.', 'Solunum gündüz de sürer, yalnız fark edilmez.', 'Öyle olsaydı oksijen gece artardı.', 'Gündüz de kullanır, ama daha çok üretir.', 'Solunum dursaydı gece oksijen azalmazdı.'],
      recap: 'İki olayı ayrı ayrı düşün: biri ışık ister, öteki hiç ara vermez. Oksijenin artması ya da azalması hangisinin hızlı olduğunu gösterir.'
    },
    {
      stem: 'Işıktaki su bitkisinden çıkan gaz bir tüpte toplanıyor. Sönmek üzere olan bir kibrit bu gaza yaklaştırılınca alevi parlıyor. Gaz için hangisi söylenir?',
      options: ['Gaz oksijendir; yanmayı destekler', 'Gaz karbondioksittir; yanmayı destekler', 'Gaz azottur; alevi parlatır', 'Gaz su buharıdır; suyun ısındığını gösterir', 'Gaz hidrojendir; bitki solunumla üretir'],
      why: ['Doğru! Fotosentezde besin yapılırken bu gaz açığa çıkar.', 'Karbondioksit alevi söndürür; fotosentezde kullanılır.', 'Azot yanmayı desteklemez.', 'Su ısınmadı; gaz ışıkla çıktı.', 'Bitki solunumla hidrojen üretmez.'],
      recap: 'Fotosentezin iki ürünü var: bitkide kalan besin ve dışarıya çıkan, canlıların soluduğu gaz.'
    }
  ]
}
