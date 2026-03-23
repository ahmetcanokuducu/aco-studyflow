# Aco StudyFlow

Aco StudyFlow, öğrencilerin ders adlarını, zorluk seviyelerini, sınav tarihlerini ve uygun çalışma saatlerini girerek otomatik haftalık çalışma planı oluşturabildiği web tabanlı bir çalışma planlayıcısıdır.

## Özellikler

- Dinamik ders ekleme ve silme
- 1-10 arası zorluk seviyesi belirleme
- Sınav tarihine göre öncelik hesaplama
- Haftanın farklı günleri için birden fazla çalışma aralığı tanımlama
- Otomatik ders önceliği sıralaması
- Haftalık çalışma planı oluşturma
- PDF olarak çıktı alma
- Tarayıcıda verileri saklama
- Yeni program oluşturma ile hızlı sıfırlama

## Kullanılan Teknolojiler

- HTML5
- CSS3
- JavaScript (Vanilla JS)

## Algoritma Mantığı

Uygulama, her ders için bir öncelik puanı üretir.

- Zorluk puanı: Kullanıcının verdiği 1-10 arası değer
- Yakınlık puanı: Sınava kalan gün sayısına göre hesaplanan değer

Öncelik formülü:

Öncelik = (Zorluk × 4) + (Yakınlık × 6)

Bu puana göre dersler sıralanır ve kullanıcının uygun olduğu zaman bloklarına dengeli biçimde dağıtılır.

## Canlı Demo

[Canlı sürümü görüntüle](https://ahmetcanokuducu.github.io/aco-studyflow/)

## Geliştirme Notu

Bu proje, yapay zeka destekli geliştirme yaklaşımıyla kısa sürede fikirden çalışan ürüne dönüştürülmüş bir ilk versiyondur. İlerleyen sürümlerde daha gerçekçi çalışma davranışları, gelişmiş önceliklendirme ve daha akıllı planlama mantıkları eklenebilir.

## Geliştirme Süreci / Sohbet Kaydı

[Proje geliştirme sohbeti](https://chatgpt.com/share/69c1926c-1510-8010-92d0-5d3c71096c11)