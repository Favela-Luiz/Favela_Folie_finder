import { hexToLab } from './colorMath.ts';
import type { RalReferenceColor } from './types.ts';

interface RawRalEntry {
  num: string;
  de: string;
  en: string;
  hex: string;
}

/**
 * Offizielle RAL-Classic-Referenztabelle (213 Normfarbtöne nach RAL 840-HR).
 * Dient ausschließlich als Farbnorm-Referenz für den RAL Finder (keine Produktdatenbank).
 */
const RAW_RAL_CLASSIC: RawRalEntry[] = [
  { num: '1000', de: 'Grünbeige', en: 'Green beige', hex: '#BEBD7F' },
  { num: '1001', de: 'Beige', en: 'Beige', hex: '#C2B078' },
  { num: '1002', de: 'Sandgelb', en: 'Sand yellow', hex: '#C6A664' },
  { num: '1003', de: 'Signalgelb', en: 'Signal yellow', hex: '#E5BE01' },
  { num: '1004', de: 'Goldgelb', en: 'Golden yellow', hex: '#CDA434' },
  { num: '1005', de: 'Honiggelb', en: 'Honey yellow', hex: '#A98307' },
  { num: '1006', de: 'Maisgelb', en: 'Maize yellow', hex: '#E4A010' },
  { num: '1007', de: 'Narzissengelb', en: 'Daffodil yellow', hex: '#DC9D00' },
  { num: '1011', de: 'Braunbeige', en: 'Brown beige', hex: '#8A6642' },
  { num: '1012', de: 'Zitronengelb', en: 'Lemon yellow', hex: '#C7B446' },
  { num: '1013', de: 'Perlweiß', en: 'Oyster white', hex: '#EAE6CA' },
  { num: '1014', de: 'Elfenbein', en: 'Ivory', hex: '#E1CC4F' },
  { num: '1015', de: 'Hellelfenbein', en: 'Light ivory', hex: '#E6D690' },
  { num: '1016', de: 'Schwefelgelb', en: 'Sulfur yellow', hex: '#EDFF21' },
  { num: '1017', de: 'Safrangelb', en: 'Saffron yellow', hex: '#F5D033' },
  { num: '1018', de: 'Zinkgelb', en: 'Zinc yellow', hex: '#F8F32B' },
  { num: '1019', de: 'Graubeige', en: 'Grey beige', hex: '#9E9764' },
  { num: '1020', de: 'Olivgelb', en: 'Olive yellow', hex: '#999950' },
  { num: '1021', de: 'Rapsgelb', en: 'Rape yellow', hex: '#F3DA0B' },
  { num: '1023', de: 'Verkehrsgelb', en: 'Traffic yellow', hex: '#FAD201' },
  { num: '1024', de: 'Ockergelb', en: 'Ochre yellow', hex: '#AEA04B' },
  { num: '1026', de: 'Leuchtgelb', en: 'Luminous yellow', hex: '#FFFF00' },
  { num: '1027', de: 'Currygelb', en: 'Curry', hex: '#9D9101' },
  { num: '1028', de: 'Melonengelb', en: 'Melon yellow', hex: '#F4A900' },
  { num: '1032', de: 'Ginstergelb', en: 'Broom yellow', hex: '#D6AE01' },
  { num: '1033', de: 'Dahliengelb', en: 'Dahlia yellow', hex: '#F3A505' },
  { num: '1034', de: 'Pastellgelb', en: 'Pastel yellow', hex: '#EFA94A' },
  { num: '1035', de: 'Perlbeige', en: 'Pearl beige', hex: '#6A5D4D' },
  { num: '1036', de: 'Perlgold', en: 'Pearl gold', hex: '#705335' },
  { num: '1037', de: 'Sonnengelb', en: 'Sun yellow', hex: '#F39F18' },
  { num: '2000', de: 'Gelborange', en: 'Yellow orange', hex: '#ED760E' },
  { num: '2001', de: 'Rotorange', en: 'Red orange', hex: '#C93C20' },
  { num: '2002', de: 'Blutorange', en: 'Vermilion', hex: '#CB2821' },
  { num: '2003', de: 'Pastellorange', en: 'Pastel orange', hex: '#FF7514' },
  { num: '2004', de: 'Reinorange', en: 'Pure orange', hex: '#F44611' },
  { num: '2005', de: 'Leuchtorange', en: 'Luminous orange', hex: '#FF2301' },
  { num: '2007', de: 'Leuchthellorange', en: 'Luminous bright orange', hex: '#FFA420' },
  { num: '2008', de: 'Hellrotorange', en: 'Bright red orange', hex: '#F75E25' },
  { num: '2009', de: 'Verkehrsorange', en: 'Traffic orange', hex: '#F54021' },
  { num: '2010', de: 'Signalorange', en: 'Signal orange', hex: '#D84B20' },
  { num: '2011', de: 'Tieforange', en: 'Deep orange', hex: '#EC7C26' },
  { num: '2012', de: 'Lachsorange', en: 'Salmon orange', hex: '#E55137' },
  { num: '2013', de: 'Perlorange', en: 'Pearl orange', hex: '#C35831' },
  { num: '3000', de: 'Feuerrot', en: 'Flame red', hex: '#AF2B1E' },
  { num: '3001', de: 'Signalrot', en: 'Signal red', hex: '#A52019' },
  { num: '3002', de: 'Karminrot', en: 'Carmine red', hex: '#A2231D' },
  { num: '3003', de: 'Rubinrot', en: 'Ruby red', hex: '#9B111E' },
  { num: '3004', de: 'Purpurrot', en: 'Purple red', hex: '#75151E' },
  { num: '3005', de: 'Weinrot', en: 'Wine red', hex: '#5E2129' },
  { num: '3007', de: 'Schwarzrot', en: 'Black red', hex: '#412227' },
  { num: '3009', de: 'Oxidrot', en: 'Oxide red', hex: '#642424' },
  { num: '3011', de: 'Braunrot', en: 'Brown red', hex: '#781F19' },
  { num: '3012', de: 'Beigerot', en: 'Beige red', hex: '#C1876B' },
  { num: '3013', de: 'Tomatenrot', en: 'Tomato red', hex: '#A12312' },
  { num: '3014', de: 'Altrosa', en: 'Antique pink', hex: '#D36E70' },
  { num: '3015', de: 'Hellrosa', en: 'Light pink', hex: '#EA899A' },
  { num: '3016', de: 'Korallenrot', en: 'Coral red', hex: '#B32821' },
  { num: '3017', de: 'Rosé', en: 'Rose', hex: '#E63244' },
  { num: '3018', de: 'Erdbeerrot', en: 'Strawberry red', hex: '#D53032' },
  { num: '3020', de: 'Verkehrsrot', en: 'Traffic red', hex: '#CC0605' },
  { num: '3022', de: 'Lachsrot', en: 'Salmon pink', hex: '#D95030' },
  { num: '3024', de: 'Leuchtrot', en: 'Luminous red', hex: '#F80000' },
  { num: '3026', de: 'Leuchthellrot', en: 'Luminous bright red', hex: '#FE0000' },
  { num: '3027', de: 'Himbeerrot', en: 'Raspberry red', hex: '#C51D34' },
  { num: '3028', de: 'Reinrot', en: 'Pure red', hex: '#CB3234' },
  { num: '3031', de: 'Orientrot', en: 'Orient red', hex: '#B32428' },
  { num: '3032', de: 'Perlrubinrot', en: 'Pearl ruby red', hex: '#721422' },
  { num: '3033', de: 'Perlrosa', en: 'Pearl pink', hex: '#B44C43' },
  { num: '4001', de: 'Rotlila', en: 'Red lilac', hex: '#6D3F5B' },
  { num: '4002', de: 'Rotviolett', en: 'Red violet', hex: '#922B3E' },
  { num: '4003', de: 'Erikaviolett', en: 'Heather violet', hex: '#DE4C8A' },
  { num: '4004', de: 'Bordeauxviolett', en: 'Claret violet', hex: '#641C34' },
  { num: '4005', de: 'Blaulila', en: 'Blue lilac', hex: '#6C4675' },
  { num: '4006', de: 'Verkehrspurpur', en: 'Traffic purple', hex: '#A03472' },
  { num: '4007', de: 'Purpurviolett', en: 'Purple violet', hex: '#4A192C' },
  { num: '4008', de: 'Signalviolett', en: 'Signal violet', hex: '#924E7D' },
  { num: '4009', de: 'Pastellviolett', en: 'Pastel violet', hex: '#A18594' },
  { num: '4010', de: 'Telemagenta', en: 'Telemagenta', hex: '#CF3476' },
  { num: '4011', de: 'Perlviolett', en: 'Pearl violet', hex: '#8673A1' },
  { num: '4012', de: 'Perlbrombeer', en: 'Pearl blackberry', hex: '#6C6874' },
  { num: '5000', de: 'Violettblau', en: 'Violet blue', hex: '#354D73' },
  { num: '5001', de: 'Grünblau', en: 'Green blue', hex: '#1F3438' },
  { num: '5002', de: 'Ultramarinblau', en: 'Ultramarine blue', hex: '#20214F' },
  { num: '5003', de: 'Saphirblau', en: 'Sapphire blue', hex: '#1D1E33' },
  { num: '5004', de: 'Schwarzblau', en: 'Black blue', hex: '#18171C' },
  { num: '5005', de: 'Signalblau', en: 'Signal blue', hex: '#1E2460' },
  { num: '5007', de: 'Brillantblau', en: 'Brilliant blue', hex: '#3E5F8A' },
  { num: '5008', de: 'Graublau', en: 'Grey blue', hex: '#26252D' },
  { num: '5009', de: 'Azurblau', en: 'Azure blue', hex: '#025669' },
  { num: '5010', de: 'Enzianblau', en: 'Gentian blue', hex: '#0E294B' },
  { num: '5011', de: 'Stahlblau', en: 'Steel blue', hex: '#231A24' },
  { num: '5012', de: 'Lichtblau', en: 'Light blue', hex: '#3B83BD' },
  { num: '5013', de: 'Kobaltblau', en: 'Cobalt blue', hex: '#1E213D' },
  { num: '5014', de: 'Taubenblau', en: 'Pigeon blue', hex: '#606E8C' },
  { num: '5015', de: 'Himmelblau', en: 'Sky blue', hex: '#2271B3' },
  { num: '5017', de: 'Verkehrsblau', en: 'Traffic blue', hex: '#063971' },
  { num: '5018', de: 'Türkisblau', en: 'Turquoise blue', hex: '#3F888F' },
  { num: '5019', de: 'Capriblau', en: 'Capri blue', hex: '#1B5583' },
  { num: '5020', de: 'Ozeanblau', en: 'Ocean blue', hex: '#1D334A' },
  { num: '5021', de: 'Wasserblau', en: 'Water blue', hex: '#256D7B' },
  { num: '5022', de: 'Nachtblau', en: 'Night blue', hex: '#252850' },
  { num: '5023', de: 'Fernblau', en: 'Distant blue', hex: '#49678D' },
  { num: '5024', de: 'Pastellblau', en: 'Pastel blue', hex: '#5D9B9B' },
  { num: '5025', de: 'Perlenzian', en: 'Pearl gentian blue', hex: '#2A6478' },
  { num: '5026', de: 'Perlnachtblau', en: 'Pearl night blue', hex: '#102C54' },
  { num: '6000', de: 'Patinagrün', en: 'Patina green', hex: '#316650' },
  { num: '6001', de: 'Smaragdgrün', en: 'Emerald green', hex: '#287233' },
  { num: '6002', de: 'Laubgrün', en: 'Leaf green', hex: '#2D572C' },
  { num: '6003', de: 'Olivgrün', en: 'Olive green', hex: '#424632' },
  { num: '6004', de: 'Blaugrün', en: 'Blue green', hex: '#1F3A3D' },
  { num: '6005', de: 'Moosgrün', en: 'Moss green', hex: '#2F4538' },
  { num: '6006', de: 'Grauoliv', en: 'Grey olive', hex: '#3E3B32' },
  { num: '6007', de: 'Flaschengrün', en: 'Bottle green', hex: '#343B29' },
  { num: '6008', de: 'Braungrün', en: 'Brown green', hex: '#39352A' },
  { num: '6009', de: 'Tannengrün', en: 'Fir green', hex: '#31372B' },
  { num: '6010', de: 'Grasgrün', en: 'Grass green', hex: '#35682D' },
  { num: '6011', de: 'Resedagrün', en: 'Reseda green', hex: '#587246' },
  { num: '6012', de: 'Schwarzgrün', en: 'Black green', hex: '#343E40' },
  { num: '6013', de: 'Schilfgrün', en: 'Reed green', hex: '#6C7156' },
  { num: '6014', de: 'Gelboliv', en: 'Yellow olive', hex: '#47402E' },
  { num: '6015', de: 'Schwarzoliv', en: 'Black olive', hex: '#3B3C36' },
  { num: '6016', de: 'Türkisgrün', en: 'Turquoise green', hex: '#1E5945' },
  { num: '6017', de: 'Maigrün', en: 'May green', hex: '#4C9141' },
  { num: '6018', de: 'Gelbgrün', en: 'Yellow green', hex: '#57A639' },
  { num: '6019', de: 'Weißgrün', en: 'Pastel green', hex: '#BDECB6' },
  { num: '6020', de: 'Chromoxidgrün', en: 'Chrome green', hex: '#2E3A23' },
  { num: '6021', de: 'Blassgrün', en: 'Pale green', hex: '#89AC76' },
  { num: '6022', de: 'Braunoliv', en: 'Olive drab', hex: '#25221B' },
  { num: '6024', de: 'Verkehrsgrün', en: 'Traffic green', hex: '#308446' },
  { num: '6025', de: 'Farngrün', en: 'Fern green', hex: '#3D642D' },
  { num: '6026', de: 'Opalgrün', en: 'Opal green', hex: '#015D52' },
  { num: '6027', de: 'Lichtgrün', en: 'Light green', hex: '#84C3BE' },
  { num: '6028', de: 'Kieferngrün', en: 'Pine green', hex: '#2C5545' },
  { num: '6029', de: 'Minzgrün', en: 'Mint green', hex: '#20603D' },
  { num: '6032', de: 'Signalgrün', en: 'Signal green', hex: '#317F43' },
  { num: '6033', de: 'Minttürkis', en: 'Mint turquoise', hex: '#497E76' },
  { num: '6034', de: 'Pastelltürkis', en: 'Pastel turquoise', hex: '#7FB5B5' },
  { num: '6035', de: 'Perlgrün', en: 'Pearl green', hex: '#1C542D' },
  { num: '6036', de: 'Perlopalgrün', en: 'Pearl opal green', hex: '#193737' },
  { num: '6037', de: 'Reingrün', en: 'Pure green', hex: '#008F39' },
  { num: '6038', de: 'Leuchtgrün', en: 'Luminous green', hex: '#00BB2D' },
  { num: '7000', de: 'Fehgrau', en: 'Squirrel grey', hex: '#78858B' },
  { num: '7001', de: 'Silbergrau', en: 'Silver grey', hex: '#8A9597' },
  { num: '7002', de: 'Olivgrau', en: 'Olive grey', hex: '#7E7B52' },
  { num: '7003', de: 'Moosgrau', en: 'Moss grey', hex: '#6C7059' },
  { num: '7004', de: 'Signalgrau', en: 'Signal grey', hex: '#969992' },
  { num: '7005', de: 'Mausgrau', en: 'Mouse grey', hex: '#646B63' },
  { num: '7006', de: 'Beigegrau', en: 'Beige grey', hex: '#6D6552' },
  { num: '7008', de: 'Khakigrau', en: 'Khaki grey', hex: '#6A5F31' },
  { num: '7009', de: 'Grüngrau', en: 'Green grey', hex: '#4D5645' },
  { num: '7010', de: 'Zeltgrau', en: 'Tarpaulin grey', hex: '#4C514A' },
  { num: '7011', de: 'Eisengrau', en: 'Iron grey', hex: '#434B4D' },
  { num: '7012', de: 'Basaltgrau', en: 'Basalt grey', hex: '#4E5754' },
  { num: '7013', de: 'Braungrau', en: 'Brown grey', hex: '#464531' },
  { num: '7015', de: 'Schiefergrau', en: 'Slate grey', hex: '#434750' },
  { num: '7016', de: 'Anthrazitgrau', en: 'Anthracite grey', hex: '#293133' },
  { num: '7021', de: 'Schwarzgrau', en: 'Black grey', hex: '#23282B' },
  { num: '7022', de: 'Umbragrau', en: 'Umbra grey', hex: '#332F2C' },
  { num: '7023', de: 'Betongrau', en: 'Concrete grey', hex: '#686C5E' },
  { num: '7024', de: 'Graphitgrau', en: 'Graphite grey', hex: '#474A51' },
  { num: '7026', de: 'Granitgrau', en: 'Granite grey', hex: '#2F353B' },
  { num: '7030', de: 'Steingrau', en: 'Stone grey', hex: '#8B8C7A' },
  { num: '7031', de: 'Blaugrau', en: 'Blue grey', hex: '#474B4E' },
  { num: '7032', de: 'Kieselgrau', en: 'Pebble grey', hex: '#B8B799' },
  { num: '7033', de: 'Zementgrau', en: 'Cement grey', hex: '#7D8471' },
  { num: '7034', de: 'Gelbgrau', en: 'Yellow grey', hex: '#8F8B66' },
  { num: '7035', de: 'Lichtgrau', en: 'Light grey', hex: '#D7D7D7' },
  { num: '7036', de: 'Platingrau', en: 'Platinum grey', hex: '#7F7679' },
  { num: '7037', de: 'Staubgrau', en: 'Dusty grey', hex: '#7D7F7D' },
  { num: '7038', de: 'Achatgrau', en: 'Agate grey', hex: '#B5B8B1' },
  { num: '7039', de: 'Quarzgrau', en: 'Quartz grey', hex: '#6C6960' },
  { num: '7040', de: 'Fenstergrau', en: 'Window grey', hex: '#9DA1AA' },
  { num: '7042', de: 'Verkehrsgrau A', en: 'Traffic grey A', hex: '#8D948D' },
  { num: '7043', de: 'Verkehrsgrau B', en: 'Traffic grey B', hex: '#4E5452' },
  { num: '7044', de: 'Seidengrau', en: 'Silk grey', hex: '#CAC4B0' },
  { num: '7045', de: 'Telegrau 1', en: 'Telegrey 1', hex: '#909090' },
  { num: '7046', de: 'Telegrau 2', en: 'Telegrey 2', hex: '#82898F' },
  { num: '7047', de: 'Telegrau 4', en: 'Telegrey 4', hex: '#D0D0D0' },
  { num: '7048', de: 'Perlmausgrau', en: 'Pearl mouse grey', hex: '#898176' },
  { num: '8000', de: 'Grünbraun', en: 'Green brown', hex: '#826C34' },
  { num: '8001', de: 'Ockerbraun', en: 'Ochre brown', hex: '#955F20' },
  { num: '8002', de: 'Signalbraun', en: 'Signal brown', hex: '#6C3B2A' },
  { num: '8003', de: 'Lehmbraun', en: 'Clay brown', hex: '#734222' },
  { num: '8004', de: 'Kupferbraun', en: 'Copper brown', hex: '#8E402A' },
  { num: '8007', de: 'Rehbraun', en: 'Fawn brown', hex: '#59351F' },
  { num: '8008', de: 'Olivbraun', en: 'Olive brown', hex: '#6F4F28' },
  { num: '8011', de: 'Nussbraun', en: 'Nut brown', hex: '#5B3A29' },
  { num: '8012', de: 'Rotbraun', en: 'Red brown', hex: '#592321' },
  { num: '8014', de: 'Sepiabraun', en: 'Sepia brown', hex: '#382C1E' },
  { num: '8015', de: 'Kastanienbraun', en: 'Chestnut brown', hex: '#633A34' },
  { num: '8016', de: 'Mahagonibraun', en: 'Mahogany brown', hex: '#4C2F27' },
  { num: '8017', de: 'Schokoladenbraun', en: 'Chocolate brown', hex: '#45322E' },
  { num: '8019', de: 'Graubraun', en: 'Grey brown', hex: '#403A3A' },
  { num: '8022', de: 'Schwarzbraun', en: 'Black brown', hex: '#212121' },
  { num: '8023', de: 'Orangebraun', en: 'Orange brown', hex: '#A65E2E' },
  { num: '8024', de: 'Beigebraun', en: 'Beige brown', hex: '#79553D' },
  { num: '8025', de: 'Blassbraun', en: 'Pale brown', hex: '#755C48' },
  { num: '8028', de: 'Terrabraun', en: 'Terra brown', hex: '#4E3B31' },
  { num: '8029', de: 'Perlkupfer', en: 'Pearl copper', hex: '#763C28' },
  { num: '9001', de: 'Cremeweiß', en: 'Cream', hex: '#FDF4E3' },
  { num: '9002', de: 'Grauweiß', en: 'Grey white', hex: '#E7EBDA' },
  { num: '9003', de: 'Signalweiß', en: 'Signal white', hex: '#F4F4F4' },
  { num: '9004', de: 'Signalschwarz', en: 'Signal black', hex: '#282828' },
  { num: '9005', de: 'Tiefschwarz', en: 'Jet black', hex: '#0A0A0A' },
  { num: '9006', de: 'Weißaluminium', en: 'White aluminium', hex: '#A5A5A5' },
  { num: '9007', de: 'Graualuminium', en: 'Grey aluminium', hex: '#8F8F8F' },
  { num: '9010', de: 'Reinweiß', en: 'Pure white', hex: '#FFFFFF' },
  { num: '9011', de: 'Graphitschwarz', en: 'Graphite black', hex: '#1C1C1C' },
  { num: '9016', de: 'Verkehrsweiß', en: 'Traffic white', hex: '#F6F6F6' },
  { num: '9017', de: 'Verkehrsschwarz', en: 'Traffic black', hex: '#1E1E1E' },
  { num: '9018', de: 'Papyrusweiß', en: 'Papyrus white', hex: '#D7D7D7' },
  { num: '9022', de: 'Perlhellgrau', en: 'Pearl light grey', hex: '#9C9C9C' },
  { num: '9023', de: 'Perldunkelgrau', en: 'Pearl dark grey', hex: '#828282' },
];

export const RAL_CLASSIC_LIST: RalReferenceColor[] = RAW_RAL_CLASSIC.map((entry) => {
  const lab = hexToLab(entry.hex) ?? { l: 50, a: 0, b: 0 };
  return {
    code: `RAL ${entry.num}`,
    numericCode: entry.num,
    system: 'RAL Classic',
    nameDe: entry.de,
    nameEn: entry.en,
    hex: entry.hex,
    lab,
    verifiedReference: true,
  };
});

/**
 * Erkennt RAL Classic (z. B. "7016", "RAL7016", "RAL 7016", "Anthrazitgrau")
 * sowie RAL Design Muster (z. B. "RAL 260 40 25").
 */
export function parseRalQuery(input: string): RalReferenceColor | null {
  const cleaned = input.trim();
  if (!cleaned) return null;

  // 1. RAL Classic Nummer extrahieren: "7016", "RAL7016", "RAL 7016"
  const classicMatch = cleaned.match(/^(?:ral\s*)?(\d{4})$/i);
  if (classicMatch) {
    const found = RAL_CLASSIC_LIST.find((r) => r.numericCode === classicMatch[1]);
    if (found) return found;
  }

  // 2. RAL Design Muster: HHH LL CC (z. B. RAL 260 40 25 oder 260-40-25)
  const designMatch = cleaned.match(/^(?:ral\s*(?:design)?\s*)?(\d{3})[-\s](\d{2})[-\s](\d{2})$/i);
  if (designMatch) {
    const h = Number(designMatch[1]);
    const l = Number(designMatch[2]);
    const c = Number(designMatch[3]);
    if (h >= 0 && h <= 360 && l >= 0 && l <= 100 && c >= 0 && c <= 120) {
      // LCH -> Lab Approximation für RAL Design (HLC-System)
      const hRad = (h * Math.PI) / 180;
      const a = Number((c * Math.cos(hRad)).toFixed(2));
      const b = Number((c * Math.sin(hRad)).toFixed(2));
      return {
        code: `RAL ${designMatch[1]} ${designMatch[2]} ${designMatch[3]}`,
        numericCode: `${designMatch[1]} ${designMatch[2]} ${designMatch[3]}`,
        system: 'RAL Design',
        nameDe: `RAL Design H${h} L${l} C${c}`,
        nameEn: `RAL Design H${h} L${l} C${c}`,
        hex: lchToApproxHex(l, c, h),
        lab: { l, a, b },
        verifiedReference: false,
      };
    }
  }

  // 3. Name-Suche in RAL Classic (Deutsch oder Englisch)
  const lower = cleaned.toLowerCase().replace(/^ral\s+/i, '');
  const exactName = RAL_CLASSIC_LIST.find(
    (r) => r.nameDe.toLowerCase() === lower || r.nameEn.toLowerCase() === lower
  );
  if (exactName) return exactName;

  const partialName = RAL_CLASSIC_LIST.find(
    (r) => r.nameDe.toLowerCase().includes(lower) || r.nameEn.toLowerCase().includes(lower)
  );
  if (partialName) return partialName;

  return null;
}

function lchToApproxHex(l: number, c: number, hDeg: number): string {
  const hRad = (hDeg * Math.PI) / 180;
  const a = c * Math.cos(hRad);
  const b = c * Math.sin(hRad);

  const fy = (l + 16) / 116;
  const fx = a / 500 + fy;
  const fz = fy - b / 200;

  const invF = (t: number) => (t > 0.206893 ? t * t * t : (t - 16 / 116) / 7.787);
  const x = invF(fx) * 0.95047;
  const y = invF(fy) * 1.0;
  const z = invF(fz) * 1.08883;

  const rLin = x * 3.2404542 + y * -1.5371385 + z * -0.4985314;
  const gLin = x * -0.969266 + y * 1.8760108 + z * 0.041556;
  const bLin = x * 0.0556434 + y * -0.2040259 + z * 1.0572252;

  const toSrgb = (v: number) => {
    const clamped = Math.max(0, Math.min(1, v));
    const s = clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
    return Math.round(Math.max(0, Math.min(255, s * 255)))
      .toString(16)
      .padStart(2, '0');
  };

  return `#${toSrgb(rLin)}${toSrgb(gLin)}${toSrgb(bLin)}`.toUpperCase();
}
