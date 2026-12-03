// Drum Lab song library: how the drummer plays well-known recordings, as the labels Drum Lab builds patterns from.
// Written from knowledge of the recordings, with a sample spot-checked against published drum transcriptions (see README).
// Line: Artist|Title|BPM|genre|Part=groove,timekeeper,crashes,fills[,flags];...
//   groove: a DL_GROOVES key. timekeeper: h hi-hat, o open hat, r ride.
//   crashes: n none, s section start, 8/4/2/1 every N bars. fills: n none, e end of section, 8/4/2 every N bars.
//   flags: g ghost notes, q bell on quarters, u bell on offbeats, b bell on 8ths, h open hat on the last "and".
const DL_SONGS_RAW = `
AC/DC|Back In Black|94|hard rock|Intro=basic,h,s,n;Verse=basic,h,s,e;Chorus=basic,h,1,e;Solo=basic,o,4,e
AC/DC|Highway to Hell|116|hard rock|Intro=silent,h,n,n;Verse=rock8,h,s,e;Chorus=rock8,o,4,e;Solo=rock8,o,4,e
AC/DC|Thunderstruck|134|hard rock|Intro=silent,h,n,n;Build=kickpulse,h,n,n;Verse=rock8,h,s,e;Chorus=rock8,o,2,e
AC/DC|You Shook Me All Night Long|127|hard rock|Intro=silent,h,n,n;Verse=rock8,h,s,e;Chorus=rock8,o,4,e;Solo=rock8,o,4,e
Guns N' Roses|Sweet Child O' Mine|125|hard rock|Intro=silent,h,n,n;Verse=rock8,h,s,e;Chorus=rock8,o,4,e;Solo=rock8,r,4,e
Guns N' Roses|Welcome to the Jungle|123|hard rock|Intro=tomgroove,h,s,e;Verse=rock8,h,s,e;Chorus=rock8,o,2,e;Breakdown=halftime,h,s,e
Guns N' Roses|Paradise City|100|hard rock|Intro=rock8,h,s,e;Verse=rock8,h,s,e;Chorus=rock8,o,4,e;Outro=punk,o,2,e
Guns N' Roses|November Rain|79|rock ballad|Intro=silent,h,n,n;Verse=rock8,h,s,e;Chorus=rock8,r,4,e;Outro=rock8,o,2,e
Led Zeppelin|When the Levee Breaks|71|hard rock|Verse=rock8,o,n,n;Chorus=rock8,o,n,n
Led Zeppelin|Rock and Roll|170|rock and roll|Intro=rock8,h,s,n;Verse=rock8,r,s,e;Chorus=rock8,r,4,e;Outro=rock8,o,2,e
Led Zeppelin|Whole Lotta Love|90|hard rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e;Breakdown=silent,h,n,n
Led Zeppelin|Black Dog|81|hard rock|Verse=silent,h,n,n;Riff=rock8,h,s,e;Solo=rock8,r,4,e
Led Zeppelin|Immigrant Song|113|hard rock|Verse=sixteenths,h,s,e;Chorus=rock8,o,2,e
Led Zeppelin|Good Times Bad Times|94|hard rock|Verse=rock8,h,s,e,gb;Chorus=rock8,o,4,e,b
Led Zeppelin|Kashmir|80|hard rock|Verse=halftime,h,n,n;Chorus=halftime,o,s,e
Led Zeppelin|Stairway to Heaven|72|rock|Verse=silent,h,n,n;Build=rock8,h,s,e;Solo=rock8,o,2,e;Outro=rock8,o,2,e
Queen|We Will Rock You|81|rock|Verse=tomgroove,h,n,n;Chorus=tomgroove,h,n,n;Solo=rock8,o,2,e
Queen|Another One Bites the Dust|110|funk rock|Verse=fouronfloor,h,n,e;Chorus=fouronfloor,o,s,e
Queen|Bohemian Rhapsody|72|rock|Intro=silent,h,n,n;Ballad=rock8,h,s,e;Opera=silent,h,n,n;Rock=rock8,o,2,e;Outro=rock8,h,s,n
Queen|Don't Stop Me Now|156|rock|Intro=silent,h,n,n;Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Queen|Under Pressure|114|rock|Intro=hatsonly,h,n,n;Verse=rock8,h,s,e;Chorus=rock8,o,4,e
The Beatles|Come Together|82|rock|Verse=tomgroove,h,n,e;Chorus=rock8,h,s,e
The Beatles|Ticket to Ride|123|rock|Verse=rock8,h,s,e;Chorus=rock8,o,s,e
The Beatles|Hey Jude|74|pop rock|Verse=silent,h,n,n;Verse 2=rock8,h,s,e;Outro=rock8,o,4,e
The Beatles|Let It Be|72|pop rock|Verse=silent,h,n,n;Chorus=rock8,h,s,e;Solo=rock8,o,4,e
The Beatles|Help!|95|pop rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
The Rolling Stones|Satisfaction|136|rock|Verse=fouronfloor,h,s,e;Chorus=fouronfloor,o,4,e
The Rolling Stones|Paint It Black|159|rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
The Rolling Stones|Start Me Up|122|rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
The Rolling Stones|Gimme Shelter|118|rock|Intro=silent,h,n,n;Verse=rock8,h,s,e;Chorus=rock8,o,4,e
The Who|Baba O'Riley|117|rock|Intro=silent,h,n,n;Verse=rock8,o,4,e;Outro=punk,o,2,2
The Who|My Generation|98|rock|Verse=rock8,o,4,4;Chorus=rock8,o,2,e
Deep Purple|Smoke on the Water|114|hard rock|Intro=hatsonly,h,n,n;Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Black Sabbath|Paranoid|163|metal|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Black Sabbath|Iron Man|76|metal|Intro=silent,h,n,n;Riff=halftime,o,s,e;Fast=rock8,o,4,e
Lynyrd Skynyrd|Sweet Home Alabama|98|southern rock|Verse=rock8,h,s,e;Chorus=rock8,h,4,e
Eagles|Hotel California|74|rock|Intro=silent,h,n,n;Verse=basic,h,n,e;Chorus=basic,h,s,e;Solo=basic,o,4,e
Fleetwood Mac|Go Your Own Way|135|rock|Verse=tomgroove,h,s,e;Chorus=rock8,o,4,e
Fleetwood Mac|Dreams|120|soft rock|Verse=rock8,h,n,n;Chorus=rock8,h,s,e
Fleetwood Mac|The Chain|76|rock|Intro=kickpulse,h,n,n;Verse=rock8,h,s,e;Outro=rock8,o,2,e
Toto|Rosanna|86|pop rock|Verse=halftime,h,s,e,g;Chorus=halftime,o,4,e,g
Toto|Africa|93|pop rock|Verse=sixteenths,h,n,e;Chorus=rock8,h,s,e
Journey|Don't Stop Believin'|119|rock|Intro=silent,h,n,n;Verse=hatsonly,h,n,n;Pre-chorus=rock8,h,s,e;Chorus=rock8,o,4,e
Bon Jovi|Livin' on a Prayer|123|rock|Intro=fouronfloor,h,s,e;Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Bon Jovi|You Give Love a Bad Name|122|rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Def Leppard|Pour Some Sugar on Me|94|hard rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Van Halen|Jump|130|rock|Intro=silent,h,n,n;Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Van Halen|Panama|143|hard rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Van Halen|Hot for Teacher|141|hard rock|Intro=metal,r,4,e;Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Kiss|Rock and Roll All Nite|143|hard rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Aerosmith|Walk This Way|108|rock|Intro=rock8,h,n,n;Verse=funk,h,s,e,g;Chorus=funk,o,4,e
Aerosmith|Dream On|79|rock ballad|Verse=silent,h,n,n;Chorus=rock8,h,s,e;Outro=rock8,o,2,e
Boston|More Than a Feeling|109|rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Survivor|Eye of the Tiger|109|rock|Intro=rock8,o,1,n;Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Billy Idol|Rebel Yell|167|rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Pat Benatar|Hit Me with Your Best Shot|127|rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Joan Jett|I Love Rock 'n' Roll|94|rock|Verse=halftime,h,s,e;Chorus=halftime,o,4,e
Tom Petty|Free Fallin'|84|rock|Intro=silent,h,n,n;Verse=rock8,h,s,e;Chorus=rock8,h,4,e
Tom Petty|American Girl|113|rock|Verse=sixteenths,h,s,e;Chorus=sixteenths,o,4,e
Bruce Springsteen|Born to Run|147|rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Bruce Springsteen|Dancing in the Dark|149|pop rock|Verse=rock8,h,s,e;Chorus=rock8,h,4,e
Dire Straits|Money for Nothing|134|rock|Intro=tomgroove,h,n,e;Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Dire Straits|Sultans of Swing|148|rock|Verse=rock8,r,n,e;Chorus=rock8,r,s,e
The Police|Every Breath You Take|117|pop rock|Verse=rock8,h,n,e;Bridge=rock8,o,s,e
The Police|Roxanne|134|reggae rock|Verse=onedrop,h,n,e;Chorus=rock8,o,4,e
The Police|Message in a Bottle|150|rock|Verse=sixteenths,h,s,e;Chorus=rock8,o,4,e
The Clash|Should I Stay or Should I Go|113|punk|Verse=rock8,h,s,e;Chorus=punk,o,2,e
The Clash|London Calling|134|punk|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Ramones|Blitzkrieg Bop|177|punk|Verse=rock8,o,4,e;Chorus=rock8,o,2,e
Sex Pistols|Anarchy in the U.K.|136|punk|Verse=rock8,o,4,e;Chorus=rock8,o,2,e
Talking Heads|Psycho Killer|124|new wave|Verse=rock8,h,n,e;Chorus=rock8,h,s,e
Blondie|Heart of Glass|112|disco|Verse=fouronfloor,h,n,e;Chorus=fouronfloor,o,s,e
The Cure|Just Like Heaven|152|new wave|Intro=sixteenths,h,s,e;Verse=rock8,h,s,e;Chorus=rock8,o,4,e
The Cure|Boys Don't Cry|167|new wave|Verse=rock8,h,s,e;Chorus=rock8,h,4,e
The Smiths|There Is a Light That Never Goes Out|135|indie|Verse=rock8,h,n,e;Chorus=rock8,r,s,e
Joy Division|Love Will Tear Us Apart|148|post-punk|Verse=sixteenths,h,s,e;Chorus=sixteenths,o,s,e
Joy Division|Disorder|165|post-punk|Verse=sixteenths,h,s,e
New Order|Blue Monday|130|synth-pop|Verse=fouronfloor,h,n,n
Depeche Mode|Enjoy the Silence|113|synth-pop|Verse=fouronfloor,h,n,e;Chorus=fouronfloor,o,s,e
Tears for Fears|Everybody Wants to Rule the World|112|pop|Verse=halftime,h,n,e;Chorus=halftime,h,s,e
a-ha|Take On Me|169|synth-pop|Intro=rock8,h,s,e;Verse=rock8,h,n,e;Chorus=rock8,h,4,e
Michael Jackson|Billie Jean|117|pop|Verse=basic,h,n,n;Chorus=basic,h,n,n
Michael Jackson|Beat It|139|pop rock|Verse=rock8,h,n,e;Chorus=rock8,o,4,e
Michael Jackson|Thriller|118|pop|Verse=funk,h,n,e;Chorus=funk,o,s,e
Prince|When Doves Cry|126|pop|Verse=fouronfloor,h,n,n
Prince|Purple Rain|113|rock ballad|Verse=halftime,h,s,e;Chorus=halftime,o,4,e;Outro=halftime,r,4,e
Phil Collins|In the Air Tonight|96|pop|Verse=silent,h,n,n;Drums=tomgroove,h,s,e
Genesis|Mama|122|pop rock|Verse=kickpulse,h,n,n
Peter Gabriel|Sledgehammer|98|pop|Verse=funk,h,s,e,g;Chorus=funk,o,s,e,g
David Bowie|Let's Dance|115|pop|Verse=fouronfloor,h,n,e;Chorus=fouronfloor,o,s,e
David Bowie|Heroes|112|rock|Verse=motorik,h,s,e;Chorus=motorik,o,4,e
David Bowie|Ziggy Stardust|135|glam rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Stevie Wonder|Superstition|100|funk|Intro=hatsonly,h,n,n;Verse=fouronfloor,h,n,e,g;Chorus=fouronfloor,h,s,e,g
Earth, Wind & Fire|September|126|disco|Verse=fouronfloor,h,s,e;Chorus=fouronfloor,o,4,e
Chic|Le Freak|120|disco|Verse=fouronfloor,h,n,e;Chorus=fouronfloor,o,s,e
Bee Gees|Stayin' Alive|104|disco|Verse=fouronfloor,h,n,e;Chorus=fouronfloor,o,s,e
Gloria Gaynor|I Will Survive|117|disco|Verse=fouronfloor,h,s,e;Chorus=fouronfloor,o,4,e
James Brown|Funky Drummer|101|funk|Verse=funk,h,n,n,g
James Brown|Cold Sweat|112|funk|Verse=funk,h,n,e,g
James Brown|Get Up (I Feel Like Being a) Sex Machine|108|funk|Verse=funk,h,n,n,g
The Meters|Cissy Strut|90|funk|Verse=funk,h,n,e,g
Tower of Power|What Is Hip|110|funk|Verse=funk,h,s,e,g;Chorus=funk,o,4,e,g
Red Hot Chili Peppers|Can't Stop|92|funk rock|Verse=sixteenths,h,s,e,g;Chorus=rock8,o,4,e
Red Hot Chili Peppers|Californication|96|alt rock|Verse=rock8,h,n,e,g;Chorus=rock8,o,s,e
Red Hot Chili Peppers|Under the Bridge|84|alt rock|Verse=silent,h,n,n;Verse 2=rock8,h,s,e,g;Outro=halftime,o,4,e
Red Hot Chili Peppers|Give It Away|91|funk rock|Verse=funk,h,s,e,g;Chorus=funk,o,4,e,g
Red Hot Chili Peppers|Scar Tissue|89|alt rock|Verse=rock8,h,n,e,g;Chorus=rock8,h,s,e,g
Red Hot Chili Peppers|By the Way|122|alt rock|Intro=sixteenths,h,n,e;Verse=funk,h,s,e,g;Chorus=rock8,o,4,e
Red Hot Chili Peppers|Snow (Hey Oh)|105|alt rock|Verse=sixteenths,h,s,e,g;Chorus=rock8,o,4,e
Red Hot Chili Peppers|Otherside|123|alt rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Nirvana|Smells Like Teen Spirit|117|grunge|Intro=rock8,o,s,e;Verse=rock8,h,s,e;Pre-chorus=rock8,h,s,e;Chorus=rock8,o,2,e
Nirvana|Come as You Are|120|grunge|Verse=rock8,h,s,e;Chorus=rock8,h,4,e
Nirvana|In Bloom|156|grunge|Verse=rock8,h,s,e;Chorus=rock8,o,2,e
Nirvana|Lithium|123|grunge|Verse=rock8,h,s,e;Chorus=rock8,o,2,e
Nirvana|Heart-Shaped Box|101|grunge|Verse=halftime,h,s,e;Chorus=rock8,o,2,e
Nirvana|Breed|155|grunge|Verse=rock8,o,4,e;Chorus=rock8,o,2,e
Nirvana|All Apologies|113|grunge|Verse=rock8,r,s,e;Chorus=rock8,o,4,e
Foo Fighters|Everlong|158|alt rock|Intro=silent,h,n,n;Verse=sixteenths,h,s,e;Chorus=rock8,o,2,e;Bridge=hatsonly,h,n,n
Foo Fighters|The Pretender|173|alt rock|Intro=silent,h,n,n;Verse=rock8,h,s,e;Chorus=rock8,o,2,e
Foo Fighters|Best of You|130|alt rock|Verse=rock8,h,s,e;Chorus=rock8,o,2,e
Foo Fighters|My Hero|128|alt rock|Intro=tomgroove,h,n,e;Verse=tomgroove,h,s,e;Chorus=rock8,o,2,e
Foo Fighters|Learn to Fly|136|alt rock|Verse=rock8,h,s,e;Chorus=rock8,r,4,e
Foo Fighters|Monkey Wrench|174|alt rock|Verse=rock8,h,s,e;Chorus=rock8,o,2,e
Foo Fighters|Times Like These|146|alt rock|Verse=rock8,h,s,e;Chorus=rock8,r,4,e
Pearl Jam|Alive|76|grunge|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Pearl Jam|Even Flow|105|grunge|Verse=rock8,h,s,e,g;Chorus=rock8,o,4,e
Pearl Jam|Jeremy|105|grunge|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Soundgarden|Black Hole Sun|105|grunge|Verse=rock8,h,s,e;Chorus=halftime,o,4,e
Soundgarden|Spoonman|110|grunge|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Alice in Chains|Man in the Box|108|grunge|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Alice in Chains|Rooster|72|grunge|Verse=rock8,h,s,e;Chorus=halftime,o,4,e
Stone Temple Pilots|Plush|76|grunge|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Smashing Pumpkins|Today|131|alt rock|Intro=silent,h,n,n;Verse=rock8,h,s,e;Chorus=rock8,o,2,e
Smashing Pumpkins|1979|127|alt rock|Verse=sixteenths,h,n,e;Chorus=sixteenths,h,s,e
Smashing Pumpkins|Bullet with Butterfly Wings|128|alt rock|Verse=rock8,h,s,e;Chorus=rock8,o,2,e
Radiohead|Creep|92|alt rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Radiohead|Karma Police|75|alt rock|Verse=rock8,h,n,e;Chorus=rock8,h,s,e
Radiohead|Paranoid Android|82|alt rock|Verse=breakbeat,h,s,e;Rock=rock8,o,2,e;Slow=halftime,r,s,e
Radiohead|15 Step|189|alt rock|Verse=breakbeat,h,n,e
Radiohead|Airbag|84|alt rock|Verse=breakbeat,h,s,e
Radiohead|No Surprises|76|alt rock|Verse=rock8,h,n,e
Radiohead|Weird Fishes/Arpeggi|153|alt rock|Verse=sixteenths,h,n,e;Build=sixteenths,o,s,e
Oasis|Wonderwall|87|britpop|Intro=silent,h,n,n;Verse=sixteenths,h,s,e;Chorus=sixteenths,o,4,e
Oasis|Don't Look Back in Anger|82|britpop|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Oasis|Champagne Supernova|75|britpop|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Oasis|Live Forever|90|britpop|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Blur|Song 2|130|britpop|Verse=rock8,h,s,e;Chorus=punk,o,1,e
Blur|Girls & Boys|130|britpop|Verse=fouronfloor,h,s,e;Chorus=fouronfloor,o,4,e
Pulp|Common People|141|britpop|Verse=rock8,h,s,e;Chorus=fouronfloor,o,4,e
The Verve|Bitter Sweet Symphony|85|britpop|Verse=hiphop,h,n,e;Chorus=hiphop,o,s,e
Green Day|Basket Case|175|punk|Intro=silent,h,n,n;Verse=rock8,h,s,e;Chorus=rock8,o,2,e
Green Day|American Idiot|186|punk|Verse=rock8,o,4,e;Chorus=rock8,o,2,e
Green Day|Boulevard of Broken Dreams|83|punk rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Green Day|When I Come Around|98|punk|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Green Day|Holiday|146|punk|Verse=rock8,h,s,e;Chorus=rock8,o,2,e
blink-182|All the Small Things|149|pop punk|Intro=silent,h,n,n;Verse=rock8,h,s,e;Chorus=rock8,o,2,e
blink-182|What's My Age Again?|158|pop punk|Verse=punk,h,s,e;Chorus=punk,o,2,e
blink-182|I Miss You|110|pop punk|Verse=breakbeat,h,s,e;Chorus=breakbeat,r,4,e
blink-182|Dammit|108|pop punk|Verse=rock8,h,s,e;Chorus=rock8,o,2,e
The Offspring|Self Esteem|104|punk|Verse=rock8,h,s,e;Chorus=rock8,o,2,e
The Offspring|The Kids Aren't Alright|100|punk|Verse=rock8,h,s,e;Chorus=rock8,o,2,e
Sum 41|Fat Lip|98|pop punk|Verse=hiphop,h,s,e;Chorus=punk,o,2,e
Weezer|Buddy Holly|121|alt rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Weezer|Say It Ain't So|76|alt rock|Verse=rock8,h,n,e;Chorus=rock8,o,4,e
Weezer|Island in the Sun|113|alt rock|Verse=rock8,h,s,e;Chorus=rock8,h,4,e
Pixies|Where Is My Mind?|81|alt rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Pixies|Debaser|143|alt rock|Verse=rock8,h,s,e;Chorus=rock8,o,2,e
R.E.M.|Losing My Religion|125|alt rock|Verse=rock8,h,n,e;Chorus=rock8,h,s,e
R.E.M.|It's the End of the World as We Know It|205|alt rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
The Killers|Mr. Brightside|148|indie rock|Intro=silent,h,n,n;Verse=sixteenths,h,s,e;Chorus=rock8,o,2,e
The Killers|Somebody Told Me|138|indie rock|Verse=fouronfloor,h,s,e;Chorus=fouronfloor,o,4,e
The Killers|When You Were Young|130|indie rock|Verse=rock8,h,s,e;Chorus=rock8,o,2,e
The Strokes|Last Nite|104|indie rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
The Strokes|Reptilia|158|indie rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
The Strokes|Someday|117|indie rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Arctic Monkeys|Do I Wanna Know?|85|indie rock|Verse=halftime,h,n,e;Chorus=halftime,o,s,e
Arctic Monkeys|R U Mine?|97|indie rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Arctic Monkeys|I Bet You Look Good on the Dancefloor|103|indie rock|Verse=punk,h,s,e;Chorus=rock8,o,2,e
Arctic Monkeys|505|140|indie rock|Verse=rock8,h,n,e;Outro=rock8,o,2,e
Arctic Monkeys|Fluorescent Adolescent|112|indie rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Franz Ferdinand|Take Me Out|105|indie rock|Intro=rock8,h,s,e;Verse=fouronfloor,h,s,e;Chorus=fouronfloor,o,4,e
The White Stripes|Seven Nation Army|124|garage rock|Verse=kickpulse,h,n,n;Chorus=rock8,o,2,e
The White Stripes|Fell in Love with a Girl|130|garage rock|Verse=punk,o,2,e
The Black Keys|Lonely Boy|167|garage rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
The Black Keys|Tighten Up|108|garage rock|Verse=hiphop,h,s,e;Chorus=rock8,o,4,e
Kings of Leon|Sex on Fire|153|rock|Verse=sixteenths,h,s,e;Chorus=rock8,o,2,e
Kings of Leon|Use Somebody|137|rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Muse|Hysteria|94|alt rock|Verse=sixteenths,h,s,e;Chorus=rock8,o,2,e
Muse|Uprising|128|alt rock|Verse=fouronfloor,h,s,e;Chorus=fouronfloor,o,4,e
Muse|Knights of Cydonia|137|alt rock|Verse=rock8,h,s,e;Chorus=rock8,o,2,e
Muse|Supermassive Black Hole|120|alt rock|Verse=funk,h,s,e;Chorus=funk,o,4,e
Muse|Plug In Baby|138|alt rock|Verse=rock8,h,s,e;Chorus=rock8,o,2,e
Coldplay|Clocks|131|pop rock|Verse=rock8,h,s,e;Chorus=rock8,h,4,e
Coldplay|Viva la Vida|138|pop rock|Verse=kickpulse,h,n,n;Chorus=rock8,o,4,e
Coldplay|Yellow|87|pop rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Coldplay|The Scientist|73|pop rock|Verse=silent,h,n,n;Outro=rock8,h,s,e
Coldplay|Fix You|69|pop rock|Verse=silent,h,n,n;Build=rock8,o,4,e
U2|With or Without You|110|rock|Verse=rock8,h,n,e;Chorus=rock8,h,s,e
U2|Sunday Bloody Sunday|103|rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
U2|Where the Streets Have No Name|126|rock|Verse=sixteenths,h,s,e;Chorus=sixteenths,o,4,e
U2|One|91|rock|Verse=rock8,h,n,e;Chorus=rock8,h,s,e
U2|Beautiful Day|136|rock|Verse=fouronfloor,h,s,e;Chorus=rock8,o,4,e
Linkin Park|In the End|105|nu metal|Verse=hiphop,h,s,e;Chorus=rock8,o,2,e
Linkin Park|Numb|110|nu metal|Verse=hiphop,h,s,e;Chorus=rock8,o,2,e
Linkin Park|Faint|135|nu metal|Verse=rock8,h,s,e;Chorus=rock8,o,2,e
Linkin Park|What I've Done|120|nu metal|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
System of a Down|Chop Suey!|127|metal|Verse=punk,o,2,e;Chorus=halftime,o,4,e
System of a Down|Toxicity|117|metal|Verse=tomgroove,h,s,e;Chorus=rock8,o,2,e
System of a Down|B.Y.O.B.|192|metal|Verse=punk,o,2,e;Chorus=rock8,o,4,e
Rage Against the Machine|Killing in the Name|86|rap metal|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Rage Against the Machine|Bulls on Parade|96|rap metal|Verse=rock8,h,s,e,g;Chorus=rock8,o,4,e
Rage Against the Machine|Guerrilla Radio|103|rap metal|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Metallica|Enter Sandman|123|metal|Intro=silent,h,n,n;Verse=rock8,h,s,e;Chorus=rock8,o,2,e
Metallica|Master of Puppets|212|metal|Verse=punk,r,2,e;Chorus=punk,o,2,e;Interlude=silent,h,n,n
Metallica|One|108|metal|Verse=rock8,h,s,e;Chorus=rock8,o,4,e;Outro=metal,r,2,e
Metallica|Nothing Else Matters|69|metal ballad|Verse=silent,h,n,n;Chorus=rock8,h,s,e
Metallica|Sad but True|88|metal|Verse=halftime,h,s,e;Chorus=rock8,o,2,e
Iron Maiden|The Trooper|160|metal|Verse=rock8,r,2,e;Chorus=rock8,o,2,e
Iron Maiden|Run to the Hills|172|metal|Intro=tomgroove,h,s,e;Verse=rock8,r,2,e;Chorus=rock8,o,2,e
Slayer|Raining Blood|200|thrash metal|Verse=punk,r,2,e;Chorus=metal,r,2,e
Pantera|Walk|98|metal|Verse=halftime,o,2,e;Chorus=halftime,o,2,e
Pantera|Cowboys from Hell|190|metal|Verse=rock8,o,2,e;Chorus=metal,r,2,e
Slipknot|Duality|144|metal|Verse=rock8,h,s,e;Chorus=metal,o,2,e
Slipknot|Psychosocial|135|metal|Verse=metal,r,2,e;Chorus=halftime,o,4,e
Tool|Schism|107|prog metal|Verse=tomgroove,h,s,e;Chorus=rock8,r,4,e
Tool|Sober|76|prog metal|Verse=rock8,h,s,e;Chorus=halftime,o,4,e
Tool|Forty Six & 2|90|prog metal|Verse=rock8,h,s,e,g;Chorus=rock8,o,4,e
Deftones|Change (In the House of Flies)|78|alt metal|Verse=rock8,h,s,e;Chorus=halftime,o,4,e
Deftones|My Own Summer|80|alt metal|Verse=halftime,h,s,e;Chorus=halftime,o,2,e
Korn|Freak on a Leash|105|nu metal|Verse=hiphop,h,s,e;Chorus=rock8,o,2,e
Avenged Sevenfold|Bat Country|183|metal|Verse=punk,r,2,e;Chorus=rock8,o,2,e
Bring Me the Horizon|Throne|93|metalcore|Verse=halftime,h,s,e;Chorus=rock8,o,2,e
Paramore|Misery Business|172|pop punk|Verse=rock8,h,s,e;Chorus=rock8,o,2,e
Paramore|Still Into You|136|pop rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
My Chemical Romance|Welcome to the Black Parade|97|emo|Intro=silent,h,n,n;March=tomgroove,h,n,e;Verse=rock8,h,s,e;Chorus=punk,o,2,e
My Chemical Romance|Helena|152|emo|Verse=rock8,h,s,e;Chorus=rock8,o,2,e
My Chemical Romance|I'm Not Okay (I Promise)|159|emo|Verse=rock8,h,s,e;Chorus=rock8,o,2,e
Fall Out Boy|Sugar, We're Goin Down|161|pop punk|Verse=rock8,h,s,e;Chorus=rock8,o,2,e
Fall Out Boy|Dance, Dance|114|pop punk|Verse=sixteenths,h,s,e;Chorus=rock8,o,2,e
Panic! at the Disco|I Write Sins Not Tragedies|170|pop punk|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Twenty One Pilots|Stressed Out|170|alt pop|Verse=halftime,h,n,e;Chorus=halftime,o,s,e
Twenty One Pilots|Heathens|90|alt pop|Verse=trap,h,n,e;Chorus=trap,o,s,e
Twenty One Pilots|Ride|75|alt pop|Verse=onedrop,h,n,e;Chorus=rock8,o,4,e
Imagine Dragons|Radioactive|136|pop rock|Verse=halftime,h,s,e;Chorus=halftime,o,2,e
Imagine Dragons|Believer|125|pop rock|Verse=kickpulse,h,n,n;Chorus=halftime,o,2,e
Imagine Dragons|Thunder|168|pop rock|Verse=halftime,h,n,e;Chorus=halftime,o,s,e
Imagine Dragons|Demons|90|pop rock|Verse=halftime,h,n,e;Chorus=halftime,o,4,e
The Lumineers|Ho Hey|80|folk pop|Verse=kickpulse,h,n,n;Chorus=kickpulse,h,n,n
Mumford & Sons|Little Lion Man|139|folk rock|Verse=kickpulse,h,n,n;Chorus=fouronfloor,o,4,e
Of Monsters and Men|Little Talks|102|indie folk|Verse=tomgroove,h,s,e;Chorus=rock8,o,4,e
Vampire Weekend|A-Punk|175|indie rock|Verse=rock8,r,s,e;Chorus=rock8,o,4,e
MGMT|Kids|122|indie pop|Verse=fouronfloor,h,n,e;Chorus=fouronfloor,o,s,e
MGMT|Electric Feel|103|indie pop|Verse=funk,h,n,e;Chorus=funk,o,s,e
Foster the People|Pumped Up Kicks|128|indie pop|Verse=hiphop,h,n,e;Chorus=hiphop,o,s,e
Tame Impala|The Less I Know the Better|117|psych pop|Verse=funk,h,n,e,g;Chorus=funk,o,s,e,g
Tame Impala|Let It Happen|125|psych pop|Verse=motorik,h,s,e;Chorus=motorik,o,4,e
Tame Impala|Elephant|116|psych rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Glass Animals|Heat Waves|81|indie pop|Verse=hiphop,h,n,e;Chorus=hiphop,o,s,e
Cage the Elephant|Ain't No Rest for the Wicked|81|alt rock|Verse=hiphop,h,s,e;Chorus=rock8,o,4,e
Cage the Elephant|Come a Little Closer|98|alt rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Portugal. The Man|Feel It Still|79|indie pop|Verse=funk,h,n,e;Chorus=funk,o,s,e
Gorillaz|Feel Good Inc.|139|alt hip hop|Verse=hiphop,h,n,e;Chorus=hiphop,o,s,e
Gorillaz|Clint Eastwood|84|alt hip hop|Verse=hiphop,h,n,e;Chorus=hiphop,o,s,e
The Strokes|The Adults Are Talking|164|indie rock|Verse=sixteenths,h,s,e;Chorus=sixteenths,o,4,e
Queens of the Stone Age|No One Knows|170|stoner rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Queens of the Stone Age|Go with the Flow|180|stoner rock|Verse=rock8,o,4,e;Chorus=rock8,o,2,e
Audioslave|Like a Stone|108|alt rock|Verse=rock8,h,n,e;Chorus=rock8,o,4,e
Audioslave|Cochise|113|alt rock|Intro=sixteenths,h,n,e;Verse=rock8,h,s,e;Chorus=rock8,o,2,e
Creedence Clearwater Revival|Fortunate Son|133|rock|Verse=rock8,o,4,e;Chorus=rock8,o,4,e
Creedence Clearwater Revival|Bad Moon Rising|180|rock|Verse=rock8,h,s,e;Chorus=rock8,h,4,e
Jimi Hendrix|Purple Haze|108|rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Jimi Hendrix|Little Wing|70|rock|Verse=rock8,h,n,e,g
Cream|Sunshine of Your Love|116|rock|Verse=tomgroove,h,n,e;Chorus=rock8,o,4,e
The Doors|Light My Fire|128|rock|Verse=rock8,r,s,e;Chorus=rock8,o,4,e
The Doors|Riders on the Storm|104|rock|Verse=jazz,r,n,e,g
Steely Dan|Aja|100|jazz rock|Verse=funk,h,s,e,g;Solo=jazz,r,4,e
Steely Dan|Peg|128|jazz rock|Verse=funk,h,s,e,g;Chorus=funk,o,s,e,g
Steely Dan|Home at Last|94|jazz rock|Verse=funk,h,s,e,g
Dave Brubeck|Take Five|172|jazz|Verse=jazz,r,n,e;Solo=jazz,r,n,e
Miles Davis|So What|136|jazz|Verse=jazz,r,n,e
John Coltrane|Giant Steps|286|jazz|Verse=jazz,r,n,e
Frank Sinatra|Fly Me to the Moon|120|swing|Verse=jazz,r,n,e;Chorus=jazz,r,s,e
Michael Bublé|Feeling Good|78|jazz pop|Verse=silent,h,n,n;Chorus=jazz,r,4,e
Amy Winehouse|Rehab|144|soul|Verse=rock8,h,s,e;Chorus=rock8,o,s,e
Amy Winehouse|Back to Black|123|soul|Verse=rock8,h,n,e;Chorus=rock8,h,s,e
Bruno Mars|Uptown Funk|115|funk pop|Verse=funk,h,s,e,g;Chorus=funk,o,4,e,g
Bruno Mars|Locked Out of Heaven|144|pop|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Bruno Mars|24K Magic|107|funk pop|Verse=hiphop,h,s,e;Chorus=hiphop,o,4,e
Daft Punk|Get Lucky|116|disco|Verse=fouronfloor,h,n,e;Chorus=fouronfloor,o,s,e
Daft Punk|One More Time|123|house|Verse=fouronfloor,h,n,n;Chorus=fouronfloor,o,s,n
Daft Punk|Around the World|121|house|Verse=fouronfloor,h,n,n
Mark Ronson|Valerie|106|soul|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Pharrell Williams|Happy|160|soul pop|Verse=fouronfloor,h,n,e;Chorus=fouronfloor,o,s,e
Justin Timberlake|Can't Stop the Feeling!|113|pop|Verse=fouronfloor,h,s,e;Chorus=fouronfloor,o,4,e
Dua Lipa|Levitating|103|pop|Verse=fouronfloor,h,s,e;Chorus=fouronfloor,o,4,e
Dua Lipa|Don't Start Now|124|pop|Verse=fouronfloor,h,n,e;Chorus=fouronfloor,o,s,e
The Weeknd|Blinding Lights|171|synth-pop|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
The Weeknd|Starboy|186|pop|Verse=trap,h,n,e;Chorus=trap,o,s,e
The Weeknd|Can't Feel My Face|108|pop|Verse=fouronfloor,h,s,e;Chorus=fouronfloor,o,4,e
Harry Styles|As It Was|174|pop|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Harry Styles|Watermelon Sugar|95|pop|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Taylor Swift|Shake It Off|160|pop|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Taylor Swift|Anti-Hero|97|pop|Verse=hiphop,h,s,e;Chorus=hiphop,o,4,e
Taylor Swift|Blank Space|96|pop|Verse=hiphop,h,s,e;Chorus=hiphop,o,4,e
Olivia Rodrigo|good 4 u|167|pop punk|Verse=rock8,h,s,e;Chorus=punk,o,2,e
Olivia Rodrigo|brutal|170|pop punk|Verse=rock8,h,s,e;Chorus=rock8,o,2,e
Billie Eilish|bad guy|135|electropop|Verse=kickpulse,h,n,n;Drop=halftime,h,s,n
Billie Eilish|Happier Than Ever|81|pop rock|Verse=silent,h,n,n;Rock=rock8,o,2,e
Ed Sheeran|Shape of You|96|pop|Verse=hiphop,h,n,e;Chorus=hiphop,o,s,e
Adele|Rolling in the Deep|105|soul pop|Verse=kickpulse,h,n,n;Pre-chorus=rock8,h,s,e;Chorus=rock8,o,4,e
Adele|Set Fire to the Rain|108|pop|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Lady Gaga|Bad Romance|119|dance pop|Verse=fouronfloor,h,s,e;Chorus=fouronfloor,o,4,e
Katy Perry|Teenage Dream|120|pop|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Kelly Clarkson|Since U Been Gone|131|pop rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Avril Lavigne|Complicated|78|pop rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Avril Lavigne|Sk8er Boi|150|pop punk|Verse=rock8,h,s,e;Chorus=rock8,o,2,e
Maroon 5|This Love|95|pop rock|Verse=funk,h,s,e,g;Chorus=funk,o,4,e
Maroon 5|Sunday Morning|88|pop rock|Verse=funk,h,n,e,g;Chorus=funk,o,s,e,g
John Mayer|Gravity|62|blues|Verse=halftime,h,n,e,g;Chorus=halftime,o,s,e
John Mayer|Slow Dancing in a Burning Room|67|pop rock|Verse=rock8,h,s,e,g;Chorus=rock8,r,4,e
Bob Marley|Is This Love|123|reggae|Verse=onedrop,h,n,e;Chorus=onedrop,h,s,e
Bob Marley|Could You Be Loved|103|reggae|Verse=fouronfloor,h,n,e
Bob Marley|Three Little Birds|74|reggae|Verse=onedrop,h,n,e;Chorus=onedrop,h,n,e
Bob Marley|Jamming|120|reggae|Verse=onedrop,h,n,e;Chorus=onedrop,h,s,e
Sublime|Santeria|91|ska punk|Verse=onedrop,h,n,e;Chorus=rock8,o,4,e
Sublime|What I Got|96|ska punk|Verse=hiphop,h,n,e
No Doubt|Don't Speak|76|pop rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Dr. Dre|Still D.R.E.|93|hip hop|Verse=hiphop,h,n,n
Eminem|Lose Yourself|86|hip hop|Verse=hiphop,h,n,e;Chorus=rock8,o,s,e
Eminem|Without Me|112|hip hop|Verse=hiphop,h,n,n
Kendrick Lamar|HUMBLE.|150|hip hop|Verse=trap,h,n,n
Kanye West|Stronger|104|hip hop|Verse=hiphop,h,n,e
Outkast|Hey Ya!|159|funk pop|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Outkast|Ms. Jackson|94|hip hop|Verse=hiphop,h,n,n
Beastie Boys|Sabotage|168|rap rock|Verse=rock8,o,4,e;Chorus=rock8,o,2,e
Run-DMC|Walk This Way|106|rap rock|Verse=funk,h,n,e;Chorus=funk,o,4,e
The Roots|The Seed (2.0)|93|hip hop|Verse=hiphop,h,s,e,g
Travis Scott|SICKO MODE|155|hip hop|Verse=trap,h,n,n
Drake|God's Plan|77|hip hop|Verse=trap,h,n,n
Post Malone|Circles|120|pop|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Post Malone|Sunflower|90|pop|Verse=hiphop,h,n,e;Chorus=hiphop,o,s,e
Lil Nas X|Old Town Road|136|country rap|Verse=trap,h,n,n
The Prodigy|Firestarter|141|big beat|Verse=breakbeat,h,s,e
The Chemical Brothers|Block Rockin' Beats|111|big beat|Verse=breakbeat,h,s,e
Fatboy Slim|The Rockafeller Skank|153|big beat|Verse=breakbeat,h,s,e
Pendulum|Watercolour|174|drum and bass|Verse=breakbeat,h,s,e;Drop=breakbeat,o,4,e
Massive Attack|Teardrop|77|trip hop|Verse=hiphop,h,n,n
Portishead|Glory Box|62|trip hop|Verse=hiphop,h,n,e
Kraftwerk|Trans-Europe Express|111|electronic|Verse=motorik,h,n,n
Neu!|Hallogallo|132|krautrock|Verse=motorik,h,n,n
Can|Vitamin C|112|krautrock|Verse=funk,h,n,e,g
LCD Soundsystem|All My Friends|142|dance punk|Verse=motorik,h,n,e;Build=motorik,o,s,e
LCD Soundsystem|Dance Yrself Clean|98|dance punk|Intro=hatsonly,h,n,n;Drop=fouronfloor,o,4,e
Rush|Tom Sawyer|88|prog rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e;Solo=rock8,r,4,e
Rush|YYZ|141|prog rock|Intro=tomgroove,h,n,e;Verse=rock8,r,4,e,q
Rush|Limelight|126|prog rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Rush|The Spirit of Radio|156|prog rock|Verse=rock8,h,s,e;Chorus=rock8,r,4,e,q
Yes|Roundabout|135|prog rock|Verse=funk,h,s,e,g;Chorus=rock8,o,4,e
Pink Floyd|Money|123|prog rock|Verse=rock8,h,n,e;Solo=rock8,o,4,e
Pink Floyd|Another Brick in the Wall, Part 2|104|rock|Verse=fouronfloor,h,n,e;Chorus=fouronfloor,h,s,e
Pink Floyd|Comfortably Numb|64|rock|Verse=rock8,h,n,e;Chorus=rock8,h,s,e;Solo=rock8,r,4,e
Pink Floyd|Wish You Were Here|61|rock|Verse=rock8,h,n,e;Chorus=rock8,h,s,e
Supertramp|The Logical Song|108|pop rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Billy Joel|Piano Man|179|pop rock|Verse=rock8,r,n,e;Chorus=rock8,r,s,e
Billy Joel|We Didn't Start the Fire|146|pop rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Elton John|Tiny Dancer|72|pop rock|Verse=silent,h,n,n;Chorus=rock8,h,s,e
Elton John|Rocket Man|68|pop rock|Verse=rock8,h,n,e;Chorus=rock8,o,4,e
Elton John|I'm Still Standing|177|pop rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Elton John|Saturday Night's Alright for Fighting|152|rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Hall & Oates|You Make My Dreams|167|pop|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Kenny Loggins|Footloose|174|pop rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Huey Lewis and the News|The Power of Love|156|pop rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Cyndi Lauper|Girls Just Want to Have Fun|120|pop|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Whitney Houston|I Wanna Dance with Somebody|119|dance pop|Verse=fouronfloor,h,s,e;Chorus=fouronfloor,o,4,e
Madonna|Like a Prayer|119|pop|Verse=fouronfloor,h,s,e;Chorus=fouronfloor,o,4,e
Rick Astley|Never Gonna Give You Up|113|dance pop|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Wham!|Wake Me Up Before You Go-Go|162|pop|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Duran Duran|Hungry Like the Wolf|128|new wave|Verse=sixteenths,h,s,e;Chorus=sixteenths,o,4,e
INXS|Need You Tonight|108|pop rock|Verse=hiphop,h,n,e
Simple Minds|Don't You (Forget About Me)|111|new wave|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Europe|The Final Countdown|118|rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Scorpions|Rock You Like a Hurricane|125|hard rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Ozzy Osbourne|Crazy Train|138|metal|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Motörhead|Ace of Spades|140|metal|Verse=punk,o,2,e;Chorus=punk,o,2,e
Judas Priest|Breaking the Law|165|metal|Verse=rock8,h,s,e;Chorus=rock8,o,2,e
Twisted Sister|We're Not Gonna Take It|142|hard rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Mötley Crüe|Kickstart My Heart|179|hard rock|Verse=rock8,o,4,e;Chorus=rock8,o,2,e
Ozzy Osbourne|Mr. Crowley|125|metal|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Alanis Morissette|You Oughta Know|105|alt rock|Verse=hiphop,h,s,e;Chorus=rock8,o,4,e
Alanis Morissette|Ironic|115|alt rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
The Cranberries|Zombie|84|alt rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
The Cranberries|Linger|92|alt rock|Verse=rock8,h,s,e;Chorus=rock8,h,4,e
Third Eye Blind|Semi-Charmed Life|102|alt rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Matchbox Twenty|3AM|108|alt rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Goo Goo Dolls|Iris|78|alt rock|Verse=silent,h,n,n;Chorus=rock8,o,4,e
Goo Goo Dolls|Slide|90|alt rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Counting Crows|Mr. Jones|142|alt rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Semisonic|Closing Time|92|alt rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Everclear|Santa Monica|108|alt rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Bush|Glycerine|80|grunge|Verse=silent,h,n,n;Chorus=rock8,o,4,e
Bush|Machinehead|100|grunge|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Live|Lightning Crashes|90|alt rock|Verse=silent,h,n,n;Chorus=rock8,o,4,e
Collective Soul|Shine|76|alt rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Incubus|Drive|91|alt rock|Verse=rock8,h,n,e,g;Chorus=rock8,h,s,e
Incubus|Wish You Were Here|90|alt rock|Verse=rock8,h,s,e,g;Chorus=rock8,o,4,e
Papa Roach|Last Resort|91|nu metal|Verse=rock8,h,s,e;Chorus=rock8,o,2,e
Evanescence|Bring Me to Life|95|alt metal|Verse=hiphop,h,s,e;Chorus=rock8,o,2,e
Three Days Grace|I Hate Everything About You|83|alt metal|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Nickelback|How You Remind Me|86|post-grunge|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Creed|Higher|78|post-grunge|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Daughtry|It's Not Over|142|rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Jet|Are You Gonna Be My Girl|105|garage rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
The Hives|Hate to Say I Told You So|108|garage rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Yeah Yeah Yeahs|Heads Will Roll|121|indie rock|Verse=fouronfloor,h,s,e;Chorus=fouronfloor,o,4,e
Yeah Yeah Yeahs|Maps|120|indie rock|Verse=tomgroove,h,n,e;Chorus=rock8,o,4,e
Interpol|Evil|158|post-punk|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Bloc Party|Banquet|142|indie rock|Verse=sixteenths,h,s,e;Chorus=rock8,o,4,e
Phoenix|1901|144|indie pop|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Two Door Cinema Club|What You Know|139|indie pop|Verse=sixteenths,h,s,e;Chorus=rock8,o,4,e
The 1975|Chocolate|98|indie pop|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
The 1975|Somebody Else|101|indie pop|Verse=hiphop,h,n,e
Arcade Fire|Wake Up|146|indie rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e;Outro=fouronfloor,o,4,e
Arcade Fire|Rebellion (Lies)|130|indie rock|Verse=fouronfloor,h,s,e;Chorus=fouronfloor,o,4,e
Modest Mouse|Float On|101|indie rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
The Shins|New Slang|115|indie folk|Verse=silent,h,n,n
Death Cab for Cutie|Soul Meets Body|128|indie rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Weezer|Hash Pipe|124|alt rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Jimmy Eat World|The Middle|162|pop punk|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Jimmy Eat World|Sweetness|154|emo|Verse=rock8,h,s,e;Chorus=rock8,o,2,e
Taking Back Sunday|Cute Without the 'E'|158|emo|Verse=rock8,h,s,e;Chorus=rock8,o,2,e
Yellowcard|Ocean Avenue|96|pop punk|Verse=rock8,h,s,e;Chorus=punk,o,2,e
Good Charlotte|Lifestyles of the Rich & Famous|98|pop punk|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Simple Plan|Welcome to My Life|145|pop punk|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
All Time Low|Dear Maria, Count Me In|181|pop punk|Verse=rock8,h,s,e;Chorus=punk,o,2,e
Neck Deep|December|75|pop punk|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Rise Against|Savior|184|punk|Verse=rock8,h,s,e;Chorus=punk,o,2,e
Bad Religion|21st Century (Digital Boy)|146|punk|Verse=rock8,h,s,e;Chorus=punk,o,2,e
NOFX|Linoleum|190|punk|Verse=punk,o,2,e
Dead Kennedys|Holiday in Cambodia|160|punk|Verse=punk,o,2,e;Chorus=punk,o,2,e
Misfits|Last Caress|180|punk|Verse=punk,o,2,e
Johnny Cash|Folsom Prison Blues|212|country|Verse=punk,h,n,e
Johnny Cash|Ring of Fire|106|country|Verse=punk,h,n,e
Dolly Parton|Jolene|111|country|Verse=rock8,h,n,e
John Denver|Take Me Home, Country Roads|82|country|Verse=rock8,h,n,e;Chorus=rock8,h,s,e
Zac Brown Band|Chicken Fried|136|country|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Chris Stapleton|Tennessee Whiskey|48|country soul|Verse=halftime,h,n,e,g;Chorus=halftime,r,s,e
Luke Combs|Beautiful Crazy|98|country|Verse=rock8,h,n,e;Chorus=rock8,h,s,e
Fleetwood Mac|Landslide|158|folk|Verse=silent,h,n,n
Simon & Garfunkel|Mrs. Robinson|92|folk rock|Verse=rock8,h,s,e;Chorus=rock8,h,4,e
Simon & Garfunkel|Cecilia|102|folk rock|Verse=tomgroove,h,n,e
Paul Simon|50 Ways to Leave Your Lover|102|soft rock|Verse=funk,h,n,e,g;Chorus=rock8,h,s,e
Bill Withers|Ain't No Sunshine|78|soul|Verse=rock8,h,n,e
Bill Withers|Use Me|79|soul|Verse=funk,h,n,e,g
Marvin Gaye|What's Going On|102|soul|Verse=funk,h,n,e,g
Otis Redding|(Sittin' On) The Dock of the Bay|104|soul|Verse=rock8,h,n,e
Aretha Franklin|Respect|115|soul|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
The Temptations|My Girl|104|soul|Verse=rock8,h,n,e;Chorus=rock8,h,s,e
Ben E. King|Stand by Me|118|soul|Verse=rock8,h,n,e
Sam Cooke|A Change Is Gonna Come|65|soul|Verse=rock8,h,n,e
Al Green|Let's Stay Together|102|soul|Verse=rock8,h,n,e,g
Earth, Wind & Fire|Let's Groove|126|funk|Verse=fouronfloor,h,s,e;Chorus=fouronfloor,o,4,e
Kool & the Gang|Celebration|121|disco|Verse=fouronfloor,h,s,e;Chorus=fouronfloor,o,4,e
Parliament|Give Up the Funk|100|funk|Verse=funk,h,s,e,g
Rick James|Super Freak|133|funk|Verse=funk,h,s,e;Chorus=funk,o,4,e
Vulfpeck|Dean Town|116|funk|Verse=funk,h,s,e,g
Jamiroquai|Virtual Insanity|93|acid jazz|Verse=funk,h,s,e,g;Chorus=funk,o,4,e,g
Jamiroquai|Canned Heat|127|acid jazz|Verse=fouronfloor,h,s,e;Chorus=fouronfloor,o,4,e
Snarky Puppy|Lingus|94|jazz fusion|Verse=funk,h,s,e,g;Solo=funk,r,4,e,g
Santana|Smooth|116|latin rock|Verse=funk,h,s,e,q;Chorus=funk,r,4,e,q
Santana|Oye Como Va|126|latin rock|Verse=funk,r,n,e,q
Gloria Estefan|Conga|124|latin pop|Verse=fouronfloor,h,s,e,q;Chorus=fouronfloor,o,4,e,q
Blue Öyster Cult|(Don't Fear) The Reaper|141|rock|Verse=rock8,h,s,e,b;Chorus=rock8,o,4,e,b
War|Low Rider|120|funk|Verse=funk,h,n,e,q
Rolling Stones|Honky Tonk Women|112|rock|Intro=silent,h,n,n,q;Verse=rock8,h,s,e,q;Chorus=rock8,o,4,e
Free|All Right Now|118|rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Thin Lizzy|The Boys Are Back in Town|140|rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
ZZ Top|La Grange|161|blues rock|Verse=rock8,h,n,e;Solo=rock8,o,4,e
ZZ Top|Sharp Dressed Man|125|blues rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Stevie Ray Vaughan|Pride and Joy|118|blues|Verse=rock8,r,s,e;Solo=rock8,r,4,e
B.B. King|The Thrill Is Gone|90|blues|Verse=halftime,h,n,e
Gary Moore|Still Got the Blues|85|blues|Verse=rock8,h,n,e;Solo=rock8,o,4,e
Black Sabbath|War Pigs|94|metal|Intro=silent,h,n,n;Verse=hatsonly,h,n,e;Riff=rock8,o,4,e
Megadeth|Symphony of Destruction|135|metal|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Ghost|Square Hammer|148|rock|Verse=rock8,h,s,e;Chorus=rock8,o,2,e
Greta Van Fleet|Highway Tune|148|hard rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Måneskin|Beggin'|134|rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Royal Blood|Figure It Out|110|rock|Verse=rock8,h,s,e;Chorus=rock8,o,2,e
Royal Blood|Out of the Black|110|rock|Verse=rock8,h,s,e;Chorus=rock8,o,2,e
Nothing But Thieves|Amsterdam|100|alt rock|Verse=rock8,h,s,e;Chorus=rock8,o,2,e
Fleet Foxes|White Winter Hymnal|125|indie folk|Verse=tomgroove,h,n,n
Bon Iver|Holocene|73|indie folk|Verse=silent,h,n,n
Hozier|Take Me to Church|129|soul|Verse=halftime,h,n,e;Chorus=halftime,o,4,e
George Ezra|Budapest|128|pop|Verse=rock8,h,n,e;Chorus=rock8,h,s,e
Mac DeMarco|Chamber of Reflection|108|indie|Verse=hiphop,h,n,n
Beach House|Space Song|147|dream pop|Verse=kickpulse,h,n,n;Chorus=halftime,o,s,e
Joji|Glimpse of Us|170|pop|Verse=silent,h,n,n
Lorde|Royals|85|pop|Verse=hiphop,h,n,n
Lorde|Green Light|129|pop|Verse=fouronfloor,h,s,e;Chorus=fouronfloor,o,4,e
Doja Cat|Say So|111|pop|Verse=funk,h,n,e
SZA|Kill Bill|89|r&b|Verse=hiphop,h,n,e
Frank Ocean|Pink + White|80|r&b|Verse=hiphop,h,n,e,g
D'Angelo|Untitled (How Does It Feel)|74|neo soul|Verse=hiphop,h,s,e,g
Erykah Badu|On & On|89|neo soul|Verse=hiphop,h,n,e,g
Anderson .Paak|Come Down|101|funk|Verse=funk,h,s,e,g
Childish Gambino|Redbone|80|funk|Verse=funk,h,n,e,g
Toto|Hold the Line|124|rock|Verse=sixteenths,h,s,e;Chorus=rock8,o,4,e
Journey|Separate Ways|131|rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Heart|Barracuda|136|hard rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Rainbow|Since You Been Gone|116|hard rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Foreigner|Juke Box Hero|88|rock|Verse=silent,h,n,n;Chorus=rock8,o,4,e
Foreigner|Hot Blooded|117|rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Cheap Trick|Surrender|134|rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
The Cars|Just What I Needed|133|new wave|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Billy Squier|The Stroke|94|rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
Billy Squier|The Big Beat|102|rock|Verse=rock8,h,s,e
Bad Company|Feel Like Makin' Love|80|rock|Verse=rock8,h,n,e;Chorus=rock8,o,4,e
Steppenwolf|Born to Be Wild|146|rock|Verse=rock8,h,s,e;Chorus=rock8,o,4,e
The Kinks|You Really Got Me|136|rock|Verse=rock8,o,4,e
The Kinks|All Day and All of the Night|140|rock|Verse=rock8,o,4,e
Chuck Berry|Johnny B. Goode|168|rock and roll|Verse=rock8,h,s,e
Elvis Presley|Hound Dog|174|rock and roll|Verse=rock8,h,s,e
Little Richard|Tutti Frutti|180|rock and roll|Verse=rock8,r,s,e
Jerry Lee Lewis|Great Balls of Fire|156|rock and roll|Verse=rock8,h,s,e
Buddy Holly|Peggy Sue|148|rock and roll|Verse=tomgroove,h,n,e
The Surfaris|Wipe Out|159|surf rock|Verse=tomgroove,h,n,e;Drum Break=tomgroove,h,n,e
Dick Dale|Misirlou|170|surf rock|Verse=punk,r,2,e
The Beach Boys|Good Vibrations|76|pop|Verse=halftime,h,n,e;Chorus=rock8,h,s,e
The Ronettes|Be My Baby|130|pop|Intro=kickpulse,h,n,n;Verse=rock8,h,s,e
The Ventures|Walk, Don't Run|154|surf rock|Verse=rock8,r,s,e
`;
const DL_GROOVE_OF = { h: "hihat", o: "openhat", r: "ride" };
const DL_CRASH_OF = { n: "none", s: "section_start", 8: "every_8_bars", 4: "every_4_bars", 2: "every_2_bars", 1: "every_bar" };
const DL_FILL_OF = { n: "none", e: "end_of_section", 8: "every_8_bars", 4: "every_4_bars", 2: "every_2_bars" };
const dlNorm = (s) => String(s || "").toLowerCase().replace(/\(.*?\)|\[.*?\]|\s-\s.*$|feat\..*$/g, "").replace(/&/g, "and").replace(/[^a-z0-9]+/g, "");
const DL_SONGS = DL_SONGS_RAW.trim().split("\n").map((line) => {
  const [artist, title, bpm, genre, parts] = line.split("|");
  return { artist, title, bpm: +bpm, genre, parts: parts.split(";").map((p) => {
    const [name, rest] = p.split("="), [groove, tk, cr, fi, fl = ""] = rest.split(",");
    return { name, groove, timekeeper: DL_GROOVE_OF[tk] || "hihat", crashes: DL_CRASH_OF[cr] || "section_start", fills_at: DL_FILL_OF[fi] || "end_of_section",
      ghost_notes: fl.includes("g"), open_hat_end: fl.includes("h"), bell: fl.includes("q") ? "quarter_notes" : fl.includes("u") ? "offbeats" : fl.includes("b") ? "eighths" : "none" };
  }) };
});
// Exact match on title and artist (ignoring case, punctuation, "(Remastered)", "- Live" and the like).
function dlFindSong(title, artist) {
  const t = dlNorm(title), a = dlNorm(artist);
  return DL_SONGS.find((s) => dlNorm(s.title) === t && (a.includes(dlNorm(s.artist)) || dlNorm(s.artist).includes(a))) || null;
}
