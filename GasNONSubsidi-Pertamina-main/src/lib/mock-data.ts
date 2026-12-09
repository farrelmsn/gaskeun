import type { GasEntity } from "@/types";

/**
 * 1:1 Live Seed Synchronization with Supabase:
 * - Table `outlet`: 16 Active Outlets (Pangkalan)
 * - Table `mitra`: 4 Verified Regional Agents (Mitra Agen)
 * - Table `inventory_balances`: Verified Physical Stocks
 */
export const INITIAL_GAS_ENTITIES: GasEntity[] = [
  {
    "id": "outlet-1",
    "dbId": 1,
    "name": "Pangkalan Bright Gas Dago Asri",
    "type": "outlet",
    "region": "Kota Bandung",
    "subdistrict": "Coblong",
    "address": "Jl. Ir. H. Juanda No. 142, Coblong, Kota Bandung",
    "latitude": -6.8852,
    "longitude": 107.6135,
    "phone": "6281399887766",
    "whatsapp": "6281399887766",
    "operatingHours": "07:00 - 20:00 WIB",
    "pdsStatus": true,
    "affiliatedAgentId": "agen-1",
    "affiliatedAgentName": "PT Gasindo Mandiri Utama",
    "verificationBadge": "Mitra Resmi",
    "lastUpdated": "Tersinkronisasi Realtime",
    "stocks": [
      {
        "productId": "bright_gas_5_5",
        "productName": "Bright Gas 5.5 kg",
        "weight": "5.5 kg",
        "status": "ready",
        "quantity": 29
      },
      {
        "productId": "bright_gas_12",
        "productName": "Bright Gas 12 kg",
        "weight": "12 kg",
        "status": "ready",
        "quantity": 21
      },
      {
        "productId": "bright_gas_can_220",
        "productName": "Bright Gas Canister",
        "weight": "220 g",
        "status": "ready",
        "quantity": 33
      },
      {
        "productId": "elpiji_50",
        "productName": "Elpiji Industri 50 kg",
        "weight": "50 kg",
        "status": "limited",
        "quantity": 4
      }
    ],
    "isOpenNow": true
  },
  {
    "id": "outlet-2",
    "dbId": 2,
    "name": "Pangkalan Berkah Gas Buahbatu",
    "type": "outlet",
    "region": "Kota Bandung",
    "subdistrict": "Lengkong",
    "address": "Jl. Buah Batu No. 214, Lengkong, Kota Bandung",
    "latitude": -6.9421,
    "longitude": 107.6248,
    "phone": "6281233445566",
    "whatsapp": "6281233445566",
    "operatingHours": "07:30 - 19:30 WIB",
    "pdsStatus": true,
    "affiliatedAgentId": "agen-1",
    "affiliatedAgentName": "PT Gasindo Mandiri Utama",
    "verificationBadge": "Mitra Resmi",
    "lastUpdated": "Tersinkronisasi Realtime",
    "stocks": [
      {
        "productId": "bright_gas_5_5",
        "productName": "Bright Gas 5.5 kg",
        "weight": "5.5 kg",
        "status": "ready",
        "quantity": 30
      },
      {
        "productId": "bright_gas_12",
        "productName": "Bright Gas 12 kg",
        "weight": "12 kg",
        "status": "ready",
        "quantity": 22
      },
      {
        "productId": "bright_gas_can_220",
        "productName": "Bright Gas Canister",
        "weight": "220 g",
        "status": "ready",
        "quantity": 34
      },
      {
        "productId": "elpiji_50",
        "productName": "Elpiji Industri 50 kg",
        "weight": "50 kg",
        "status": "limited",
        "quantity": 6
      }
    ],
    "isOpenNow": true
  },
  {
    "id": "outlet-3",
    "dbId": 3,
    "name": "Pangkalan Sumber Gas Antapani",
    "type": "outlet",
    "region": "Kota Bandung",
    "subdistrict": "Antapani",
    "address": "Jl. Terusan Jakarta No. 77, Antapani, Kota Bandung",
    "latitude": -6.9145,
    "longitude": 107.6589,
    "phone": "6281572009988",
    "whatsapp": "6281572009988",
    "operatingHours": "08:00 - 19:00 WIB",
    "pdsStatus": true,
    "affiliatedAgentId": "agen-1",
    "affiliatedAgentName": "PT Gasindo Mandiri Utama",
    "verificationBadge": "Mitra Resmi",
    "lastUpdated": "Tersinkronisasi Realtime",
    "stocks": [
      {
        "productId": "bright_gas_5_5",
        "productName": "Bright Gas 5.5 kg",
        "weight": "5.5 kg",
        "status": "limited",
        "quantity": 5
      },
      {
        "productId": "bright_gas_12",
        "productName": "Bright Gas 12 kg",
        "weight": "12 kg",
        "status": "limited",
        "quantity": 4
      },
      {
        "productId": "bright_gas_can_220",
        "productName": "Bright Gas Canister",
        "weight": "220 g",
        "status": "limited",
        "quantity": 8
      },
      {
        "productId": "elpiji_50",
        "productName": "Elpiji Industri 50 kg",
        "weight": "50 kg",
        "status": "limited",
        "quantity": 4
      }
    ],
    "isOpenNow": true
  },
  {
    "id": "outlet-4",
    "dbId": 4,
    "name": "Pangkalan Sukajadi Prima Gas",
    "type": "outlet",
    "region": "Kota Bandung",
    "subdistrict": "Sukajadi",
    "address": "Jl. Sukajadi No. 188, Sukajadi, Kota Bandung",
    "latitude": -6.8891,
    "longitude": 107.5964,
    "phone": "6281221133445",
    "whatsapp": "6281221133445",
    "operatingHours": "07:00 - 20:30 WIB",
    "pdsStatus": true,
    "affiliatedAgentId": "agen-1",
    "affiliatedAgentName": "PT Gasindo Mandiri Utama",
    "verificationBadge": "Mitra Resmi",
    "lastUpdated": "Tersinkronisasi Realtime",
    "stocks": [
      {
        "productId": "bright_gas_5_5",
        "productName": "Bright Gas 5.5 kg",
        "weight": "5.5 kg",
        "status": "ready",
        "quantity": 32
      },
      {
        "productId": "bright_gas_12",
        "productName": "Bright Gas 12 kg",
        "weight": "12 kg",
        "status": "ready",
        "quantity": 24
      },
      {
        "productId": "bright_gas_can_220",
        "productName": "Bright Gas Canister",
        "weight": "220 g",
        "status": "ready",
        "quantity": 36
      },
      {
        "productId": "elpiji_50",
        "productName": "Elpiji Industri 50 kg",
        "weight": "50 kg",
        "status": "limited",
        "quantity": 6
      }
    ],
    "isOpenNow": true
  },
  {
    "id": "outlet-5",
    "dbId": 5,
    "name": "Pangkalan Gas Arcamanik Mandiri",
    "type": "outlet",
    "region": "Kota Bandung",
    "subdistrict": "Arcamanik",
    "address": "Jl. Pacuan Kuda No. 45, Arcamanik, Kota Bandung",
    "latitude": -6.9122,
    "longitude": 107.6745,
    "phone": "6281388990011",
    "whatsapp": "6281388990011",
    "operatingHours": "07:30 - 18:30 WIB",
    "pdsStatus": false,
    "affiliatedAgentId": "agen-1",
    "affiliatedAgentName": "PT Gasindo Mandiri Utama",
    "verificationBadge": "Mitra Resmi",
    "lastUpdated": "Tersinkronisasi Realtime",
    "stocks": [
      {
        "productId": "bright_gas_5_5",
        "productName": "Bright Gas 5.5 kg",
        "weight": "5.5 kg",
        "status": "ready",
        "quantity": 33
      },
      {
        "productId": "bright_gas_12",
        "productName": "Bright Gas 12 kg",
        "weight": "12 kg",
        "status": "ready",
        "quantity": 25
      },
      {
        "productId": "bright_gas_can_220",
        "productName": "Bright Gas Canister",
        "weight": "220 g",
        "status": "ready",
        "quantity": 37
      },
      {
        "productId": "elpiji_50",
        "productName": "Elpiji Industri 50 kg",
        "weight": "50 kg",
        "status": "limited",
        "quantity": 4
      }
    ],
    "isOpenNow": true
  },
  {
    "id": "outlet-6",
    "dbId": 6,
    "name": "Pangkalan Gas Soreang Indah",
    "type": "outlet",
    "region": "Kabupaten Bandung",
    "subdistrict": "Soreang",
    "address": "Jl. Raya Soreang-Banjaran No. 54, Soreang, Kab. Bandung",
    "latitude": -7.0258,
    "longitude": 107.5261,
    "phone": "6281299001122",
    "whatsapp": "6281299001122",
    "operatingHours": "07:00 - 18:00 WIB",
    "pdsStatus": true,
    "affiliatedAgentId": "agen-2",
    "affiliatedAgentName": "PT Parahyangan Gas Perkasa",
    "verificationBadge": "Mitra Resmi",
    "lastUpdated": "Tersinkronisasi Realtime",
    "stocks": [
      {
        "productId": "bright_gas_5_5",
        "productName": "Bright Gas 5.5 kg",
        "weight": "5.5 kg",
        "status": "ready",
        "quantity": 34
      },
      {
        "productId": "bright_gas_12",
        "productName": "Bright Gas 12 kg",
        "weight": "12 kg",
        "status": "ready",
        "quantity": 26
      },
      {
        "productId": "bright_gas_can_220",
        "productName": "Bright Gas Canister",
        "weight": "220 g",
        "status": "ready",
        "quantity": 38
      },
      {
        "productId": "elpiji_50",
        "productName": "Elpiji Industri 50 kg",
        "weight": "50 kg",
        "status": "limited",
        "quantity": 6
      }
    ],
    "isOpenNow": true
  },
  {
    "id": "outlet-7",
    "dbId": 7,
    "name": "Pangkalan Bright Gas Bojongsoang Telkom",
    "type": "outlet",
    "region": "Kabupaten Bandung",
    "subdistrict": "Bojongsoang",
    "address": "Jl. Raya Bojongsoang No. 112, Bojongsoang, Kab. Bandung",
    "latitude": -6.9765,
    "longitude": 107.6354,
    "phone": "6281377665544",
    "whatsapp": "6281377665544",
    "operatingHours": "07:30 - 20:00 WIB",
    "pdsStatus": true,
    "affiliatedAgentId": "agen-2",
    "affiliatedAgentName": "PT Parahyangan Gas Perkasa",
    "verificationBadge": "Mitra Resmi",
    "lastUpdated": "Tersinkronisasi Realtime",
    "stocks": [
      {
        "productId": "bright_gas_5_5",
        "productName": "Bright Gas 5.5 kg",
        "weight": "5.5 kg",
        "status": "ready",
        "quantity": 35
      },
      {
        "productId": "bright_gas_12",
        "productName": "Bright Gas 12 kg",
        "weight": "12 kg",
        "status": "ready",
        "quantity": 27
      },
      {
        "productId": "bright_gas_can_220",
        "productName": "Bright Gas Canister",
        "weight": "220 g",
        "status": "ready",
        "quantity": 39
      },
      {
        "productId": "elpiji_50",
        "productName": "Elpiji Industri 50 kg",
        "weight": "50 kg",
        "status": "limited",
        "quantity": 4
      }
    ],
    "isOpenNow": true
  },
  {
    "id": "outlet-8",
    "dbId": 8,
    "name": "Pangkalan Gas Cileunyi Raya",
    "type": "outlet",
    "region": "Kabupaten Bandung",
    "subdistrict": "Cileunyi",
    "address": "Jl. Raya Cinunuk No. 201, Cileunyi, Kab. Bandung",
    "latitude": -6.9362,
    "longitude": 107.7341,
    "phone": "6281266554433",
    "whatsapp": "6281266554433",
    "operatingHours": "07:30 - 19:00 WIB",
    "pdsStatus": true,
    "affiliatedAgentId": "agen-2",
    "affiliatedAgentName": "PT Parahyangan Gas Perkasa",
    "verificationBadge": "Mitra Resmi",
    "lastUpdated": "Tersinkronisasi Realtime",
    "stocks": [
      {
        "productId": "bright_gas_5_5",
        "productName": "Bright Gas 5.5 kg",
        "weight": "5.5 kg",
        "status": "limited",
        "quantity": 5
      },
      {
        "productId": "bright_gas_12",
        "productName": "Bright Gas 12 kg",
        "weight": "12 kg",
        "status": "limited",
        "quantity": 4
      },
      {
        "productId": "bright_gas_can_220",
        "productName": "Bright Gas Canister",
        "weight": "220 g",
        "status": "limited",
        "quantity": 8
      },
      {
        "productId": "elpiji_50",
        "productName": "Elpiji Industri 50 kg",
        "weight": "50 kg",
        "status": "limited",
        "quantity": 6
      }
    ],
    "isOpenNow": true
  },
  {
    "id": "outlet-9",
    "dbId": 9,
    "name": "Pangkalan Bright Gas Baros Cimahi",
    "type": "outlet",
    "region": "Kota Cimahi",
    "subdistrict": "Cimahi Tengah",
    "address": "Jl. HMS Mintaredja No. 66, Baros, Kota Cimahi",
    "latitude": -6.8924,
    "longitude": 107.5392,
    "phone": "6281355443322",
    "whatsapp": "6281355443322",
    "operatingHours": "07:00 - 19:30 WIB",
    "pdsStatus": true,
    "affiliatedAgentId": "agen-3",
    "affiliatedAgentName": "PT Sinar Bandung Gas",
    "verificationBadge": "Mitra Resmi",
    "lastUpdated": "Tersinkronisasi Realtime",
    "stocks": [
      {
        "productId": "bright_gas_5_5",
        "productName": "Bright Gas 5.5 kg",
        "weight": "5.5 kg",
        "status": "ready",
        "quantity": 37
      },
      {
        "productId": "bright_gas_12",
        "productName": "Bright Gas 12 kg",
        "weight": "12 kg",
        "status": "ready",
        "quantity": 29
      },
      {
        "productId": "bright_gas_can_220",
        "productName": "Bright Gas Canister",
        "weight": "220 g",
        "status": "ready",
        "quantity": 41
      },
      {
        "productId": "elpiji_50",
        "productName": "Elpiji Industri 50 kg",
        "weight": "50 kg",
        "status": "limited",
        "quantity": 4
      }
    ],
    "isOpenNow": true
  },
  {
    "id": "outlet-10",
    "dbId": 10,
    "name": "Pangkalan Gas Lembang Asri Horeka",
    "type": "outlet",
    "region": "Kabupaten Bandung Barat",
    "subdistrict": "Lembang",
    "address": "Jl. Raya Lembang No. 240, Lembang, Kab. Bandung Barat",
    "latitude": -6.8185,
    "longitude": 107.6169,
    "phone": "6281244332211",
    "whatsapp": "6281244332211",
    "operatingHours": "07:00 - 19:00 WIB",
    "pdsStatus": true,
    "affiliatedAgentId": "agen-3",
    "affiliatedAgentName": "PT Sinar Bandung Gas",
    "verificationBadge": "Mitra Resmi",
    "lastUpdated": "Tersinkronisasi Realtime",
    "stocks": [
      {
        "productId": "bright_gas_5_5",
        "productName": "Bright Gas 5.5 kg",
        "weight": "5.5 kg",
        "status": "ready",
        "quantity": 38
      },
      {
        "productId": "bright_gas_12",
        "productName": "Bright Gas 12 kg",
        "weight": "12 kg",
        "status": "ready",
        "quantity": 20
      },
      {
        "productId": "bright_gas_can_220",
        "productName": "Bright Gas Canister",
        "weight": "220 g",
        "status": "ready",
        "quantity": 42
      },
      {
        "productId": "elpiji_50",
        "productName": "Elpiji Industri 50 kg",
        "weight": "50 kg",
        "status": "limited",
        "quantity": 6
      }
    ],
    "isOpenNow": true
  },
  {
    "id": "outlet-11",
    "dbId": 11,
    "name": "Pangkalan Bright Gas Kota Baru Parahyangan",
    "type": "outlet",
    "region": "Kabupaten Bandung Barat",
    "subdistrict": "Padalarang",
    "address": "Jl. Raya Padalarang No. 412, Padalarang, Kab. Bandung Barat",
    "latitude": -6.8438,
    "longitude": 107.4785,
    "phone": "6281311223344",
    "whatsapp": "6281311223344",
    "operatingHours": "07:30 - 19:30 WIB",
    "pdsStatus": true,
    "affiliatedAgentId": "agen-3",
    "affiliatedAgentName": "PT Sinar Bandung Gas",
    "verificationBadge": "Mitra Resmi",
    "lastUpdated": "Tersinkronisasi Realtime",
    "stocks": [
      {
        "productId": "bright_gas_5_5",
        "productName": "Bright Gas 5.5 kg",
        "weight": "5.5 kg",
        "status": "ready",
        "quantity": 39
      },
      {
        "productId": "bright_gas_12",
        "productName": "Bright Gas 12 kg",
        "weight": "12 kg",
        "status": "ready",
        "quantity": 21
      },
      {
        "productId": "bright_gas_can_220",
        "productName": "Bright Gas Canister",
        "weight": "220 g",
        "status": "ready",
        "quantity": 43
      },
      {
        "productId": "elpiji_50",
        "productName": "Elpiji Industri 50 kg",
        "weight": "50 kg",
        "status": "limited",
        "quantity": 4
      }
    ],
    "isOpenNow": true
  },
  {
    "id": "outlet-12",
    "dbId": 12,
    "name": "Pangkalan Bright Gas Jatinangor Edupark",
    "type": "outlet",
    "region": "Kabupaten Sumedang",
    "subdistrict": "Jatinangor",
    "address": "Jl. Raya Jatinangor No. 88, Jatinangor, Kab. Sumedang",
    "latitude": -6.9341,
    "longitude": 107.7689,
    "phone": "6281299881122",
    "whatsapp": "6281299881122",
    "operatingHours": "07:00 - 20:00 WIB",
    "pdsStatus": true,
    "affiliatedAgentId": "agen-4",
    "affiliatedAgentName": "PT Priangan Timur Energi",
    "verificationBadge": "Mitra Resmi",
    "lastUpdated": "Tersinkronisasi Realtime",
    "stocks": [
      {
        "productId": "bright_gas_5_5",
        "productName": "Bright Gas 5.5 kg",
        "weight": "5.5 kg",
        "status": "ready",
        "quantity": 40
      },
      {
        "productId": "bright_gas_12",
        "productName": "Bright Gas 12 kg",
        "weight": "12 kg",
        "status": "ready",
        "quantity": 22
      },
      {
        "productId": "bright_gas_can_220",
        "productName": "Bright Gas Canister",
        "weight": "220 g",
        "status": "ready",
        "quantity": 32
      },
      {
        "productId": "elpiji_50",
        "productName": "Elpiji Industri 50 kg",
        "weight": "50 kg",
        "status": "limited",
        "quantity": 6
      }
    ],
    "isOpenNow": true
  },
  {
    "id": "outlet-13",
    "dbId": 13,
    "name": "Pangkalan Gas Sumedang Utara",
    "type": "outlet",
    "region": "Kabupaten Sumedang",
    "subdistrict": "Sumedang Utara",
    "address": "Jl. Mayor Abdurahman No. 125, Sumedang Utara, Kab. Sumedang",
    "latitude": -6.8452,
    "longitude": 107.9214,
    "phone": "6281366778899",
    "whatsapp": "6281366778899",
    "operatingHours": "07:30 - 18:30 WIB",
    "pdsStatus": true,
    "affiliatedAgentId": "agen-4",
    "affiliatedAgentName": "PT Priangan Timur Energi",
    "verificationBadge": "Mitra Resmi",
    "lastUpdated": "Tersinkronisasi Realtime",
    "stocks": [
      {
        "productId": "bright_gas_5_5",
        "productName": "Bright Gas 5.5 kg",
        "weight": "5.5 kg",
        "status": "ready",
        "quantity": 41
      },
      {
        "productId": "bright_gas_12",
        "productName": "Bright Gas 12 kg",
        "weight": "12 kg",
        "status": "ready",
        "quantity": 23
      },
      {
        "productId": "bright_gas_can_220",
        "productName": "Bright Gas Canister",
        "weight": "220 g",
        "status": "ready",
        "quantity": 33
      },
      {
        "productId": "elpiji_50",
        "productName": "Elpiji Industri 50 kg",
        "weight": "50 kg",
        "status": "limited",
        "quantity": 4
      }
    ],
    "isOpenNow": true
  },
  {
    "id": "outlet-14",
    "dbId": 14,
    "name": "Pangkalan Bright Gas Tarogong Garut",
    "type": "outlet",
    "region": "Kabupaten Garut",
    "subdistrict": "Tarogong Kaler",
    "address": "Jl. Otista No. 190, Tarogong Kaler, Kab. Garut",
    "latitude": -7.1945,
    "longitude": 107.8821,
    "phone": "6281277889900",
    "whatsapp": "6281277889900",
    "operatingHours": "07:30 - 19:00 WIB",
    "pdsStatus": true,
    "affiliatedAgentId": "agen-4",
    "affiliatedAgentName": "PT Priangan Timur Energi",
    "verificationBadge": "Mitra Resmi",
    "lastUpdated": "Tersinkronisasi Realtime",
    "stocks": [
      {
        "productId": "bright_gas_5_5",
        "productName": "Bright Gas 5.5 kg",
        "weight": "5.5 kg",
        "status": "ready",
        "quantity": 42
      },
      {
        "productId": "bright_gas_12",
        "productName": "Bright Gas 12 kg",
        "weight": "12 kg",
        "status": "ready",
        "quantity": 24
      },
      {
        "productId": "bright_gas_can_220",
        "productName": "Bright Gas Canister",
        "weight": "220 g",
        "status": "ready",
        "quantity": 34
      },
      {
        "productId": "elpiji_50",
        "productName": "Elpiji Industri 50 kg",
        "weight": "50 kg",
        "status": "limited",
        "quantity": 6
      }
    ],
    "isOpenNow": true
  },
  {
    "id": "outlet-15",
    "dbId": 15,
    "name": "Pangkalan Sinar Gas Cibiru (Pendaftar Baru)",
    "type": "outlet",
    "region": "Kota Bandung",
    "subdistrict": "Cibiru",
    "address": "Jl. A.H. Nasution No. 312, Cibiru, Kota Bandung",
    "latitude": -6.9288,
    "longitude": 107.7165,
    "phone": "6281288776655",
    "whatsapp": "6281288776655",
    "operatingHours": "07:30 - 19:30 WIB",
    "pdsStatus": true,
    "affiliatedAgentId": "agen-1",
    "affiliatedAgentName": "PT Gasindo Mandiri Utama",
    "verificationBadge": "Mitra Resmi",
    "lastUpdated": "Tersinkronisasi Realtime",
    "stocks": [
      {
        "productId": "bright_gas_5_5",
        "productName": "Bright Gas 5.5 kg",
        "weight": "5.5 kg",
        "status": "ready",
        "quantity": 25
      },
      {
        "productId": "bright_gas_12",
        "productName": "Bright Gas 12 kg",
        "weight": "12 kg",
        "status": "ready",
        "quantity": 15
      },
      {
        "productId": "bright_gas_can_220",
        "productName": "Bright Gas Canister",
        "weight": "220 g",
        "status": "ready",
        "quantity": 20
      },
      {
        "productId": "elpiji_50",
        "productName": "Elpiji Industri 50 kg",
        "weight": "50 kg",
        "status": "limited",
        "quantity": 4
      }
    ],
    "isOpenNow": true
  },
  {
    "id": "outlet-17",
    "dbId": 17,
    "name": "Pangkalan Bright Gas Mitra Mart Dago",
    "type": "outlet",
    "region": "Kota Bandung",
    "subdistrict": "Coblong",
    "address": "dsfffer",
    "latitude": -6.9175,
    "longitude": 107.6191,
    "phone": "081399887766",
    "whatsapp": "6281399887766",
    "operatingHours": "07:30 - 19:30 WIB",
    "pdsStatus": true,
    "affiliatedAgentId": "agen-1",
    "affiliatedAgentName": "PT Gasindo Mandiri Utama",
    "verificationBadge": "Mitra Resmi",
    "lastUpdated": "Tersinkronisasi Realtime",
    "stocks": [
      {
        "productId": "bright_gas_5_5",
        "productName": "Bright Gas 5.5 kg",
        "weight": "5.5 kg",
        "status": "ready",
        "quantity": 25
      },
      {
        "productId": "bright_gas_12",
        "productName": "Bright Gas 12 kg",
        "weight": "12 kg",
        "status": "ready",
        "quantity": 15
      },
      {
        "productId": "bright_gas_can_220",
        "productName": "Bright Gas Canister",
        "weight": "220 g",
        "status": "ready",
        "quantity": 20
      },
      {
        "productId": "elpiji_50",
        "productName": "Elpiji Industri 50 kg",
        "weight": "50 kg",
        "status": "limited",
        "quantity": 4
      }
    ],
    "isOpenNow": true
  },
  {
    "id": "agen-1",
    "dbId": 1,
    "name": "PT Gasindo Mandiri Utama",
    "type": "agen",
    "region": "Kota Bandung",
    "subdistrict": "Cibeunying Kaler",
    "address": "Jalan Brigadir Jenderal Katamso 57, Kel. Cihaurgeulis, Kec. Cibeunying Kaler, Kota Bandung, 40122",
    "latitude": -6.903208,
    "longitude": 107.632649,
    "phone": "6281220011223",
    "whatsapp": "6281220011223",
    "operatingHours": "07:00 - 17:00 WIB",
    "pdsStatus": true,
    "verificationBadge": "Pertamina Official",
    "lastUpdated": "Tersinkronisasi Realtime",
    "stocks": [
      {
        "productId": "bright_gas_5_5",
        "productName": "Bright Gas 5.5 kg",
        "weight": "5.5 kg",
        "status": "ready",
        "quantity": 440
      },
      {
        "productId": "bright_gas_12",
        "productName": "Bright Gas 12 kg",
        "weight": "12 kg",
        "status": "ready",
        "quantity": 325
      },
      {
        "productId": "bright_gas_can_220",
        "productName": "Bright Gas Canister",
        "weight": "220 g",
        "status": "ready",
        "quantity": 370
      },
      {
        "productId": "elpiji_50",
        "productName": "Elpiji Industri 50 kg",
        "weight": "50 kg",
        "status": "ready",
        "quantity": 60
      }
    ],
    "isOpenNow": true
  },
  {
    "id": "agen-2",
    "dbId": 2,
    "name": "PT Parahyangan Gas Perkasa",
    "type": "agen",
    "region": "Kabupaten Bandung",
    "subdistrict": "Margahayu",
    "address": "Jl. Raya Kopo Sayati No. 188, Margahayu, Kab. Bandung",
    "latitude": -6.9698,
    "longitude": 107.5742,
    "phone": "6281322114455",
    "whatsapp": "6281322114455",
    "operatingHours": "07:30 - 17:00 WIB",
    "pdsStatus": true,
    "verificationBadge": "Pertamina Official",
    "lastUpdated": "Tersinkronisasi Realtime",
    "stocks": [
      {
        "productId": "bright_gas_5_5",
        "productName": "Bright Gas 5.5 kg",
        "weight": "5.5 kg",
        "status": "ready",
        "quantity": 460
      },
      {
        "productId": "bright_gas_12",
        "productName": "Bright Gas 12 kg",
        "weight": "12 kg",
        "status": "ready",
        "quantity": 340
      },
      {
        "productId": "bright_gas_can_220",
        "productName": "Bright Gas Canister",
        "weight": "220 g",
        "status": "ready",
        "quantity": 380
      },
      {
        "productId": "elpiji_50",
        "productName": "Elpiji Industri 50 kg",
        "weight": "50 kg",
        "status": "ready",
        "quantity": 65
      }
    ],
    "isOpenNow": true
  },
  {
    "id": "agen-3",
    "dbId": 3,
    "name": "PT Sinar Bandung Gas",
    "type": "agen",
    "region": "Kota Cimahi",
    "subdistrict": "Cimahi Tengah",
    "address": "Jl. Jend. H. Amir Machmud No. 310, Cimahi Tengah, Kota Cimahi",
    "latitude": -6.8784,
    "longitude": 107.5485,
    "phone": "6281223344556",
    "whatsapp": "6281223344556",
    "operatingHours": "07:00 - 17:00 WIB",
    "pdsStatus": true,
    "verificationBadge": "Pertamina Official",
    "lastUpdated": "Tersinkronisasi Realtime",
    "stocks": [
      {
        "productId": "bright_gas_5_5",
        "productName": "Bright Gas 5.5 kg",
        "weight": "5.5 kg",
        "status": "ready",
        "quantity": 480
      },
      {
        "productId": "bright_gas_12",
        "productName": "Bright Gas 12 kg",
        "weight": "12 kg",
        "status": "ready",
        "quantity": 355
      },
      {
        "productId": "bright_gas_can_220",
        "productName": "Bright Gas Canister",
        "weight": "220 g",
        "status": "ready",
        "quantity": 390
      },
      {
        "productId": "elpiji_50",
        "productName": "Elpiji Industri 50 kg",
        "weight": "50 kg",
        "status": "ready",
        "quantity": 70
      }
    ],
    "isOpenNow": true
  },
  {
    "id": "agen-4",
    "dbId": 4,
    "name": "PT Priangan Timur Energi",
    "type": "agen",
    "region": "Kabupaten Sumedang",
    "subdistrict": "Jatinangor",
    "address": "Jl. Raya Jatinangor No. 115, Jatinangor, Kab. Sumedang",
    "latitude": -6.9325,
    "longitude": 107.7712,
    "phone": "6281394455667",
    "whatsapp": "6281394455667",
    "operatingHours": "07:30 - 17:00 WIB",
    "pdsStatus": true,
    "verificationBadge": "Pertamina Official",
    "lastUpdated": "Tersinkronisasi Realtime",
    "stocks": [
      {
        "productId": "bright_gas_5_5",
        "productName": "Bright Gas 5.5 kg",
        "weight": "5.5 kg",
        "status": "ready",
        "quantity": 500
      },
      {
        "productId": "bright_gas_12",
        "productName": "Bright Gas 12 kg",
        "weight": "12 kg",
        "status": "ready",
        "quantity": 370
      },
      {
        "productId": "bright_gas_can_220",
        "productName": "Bright Gas Canister",
        "weight": "220 g",
        "status": "ready",
        "quantity": 400
      },
      {
        "productId": "elpiji_50",
        "productName": "Elpiji Industri 50 kg",
        "weight": "50 kg",
        "status": "ready",
        "quantity": 75
      }
    ],
    "isOpenNow": true
  }
];

export const PRODUCTS_CATALOG = [
  {
    id: "bright_gas_5_5",
    name: "Bright Gas 5,5 Kg",
    tagline: "Lebih Ringan & Praktis untuk Dapur Modern",
    category: "household",
    image: "/images/products/bright-gas-5-5kg.png",
    tradeInAvailable: true,
    tradeInText: "Program Trade-In: Tukar 2 tabung 3 kg kosong jadi 1 tabung 5,5 kg isi",
    description:
      "Dilengkapi teknologi katup ganda Double Spindle Valve System (DSVS) yang 2x lebih aman dari kebocoran serta segel hologram resmi Pertamina.",
    priceRef: "Rp 104.000",
    perdanaPrice: "Rp 340.000",
    color: "bg-pink-600 text-white",
    badgeColor: "bg-pink-50 text-[#E6007E] border-pink-200",
    borderColor: "border-pink-200",
    pdsDeliveryReady: true,
    specs: [
      "Berat Total Tabung ~12,6 kg (Netto 5,5 kg)",
      "Katup Pengaman Ganda (DSVS Technology)",
      "Segel Hologram Resmi & QR Code Tracing",
      "Siap Antar Pesan Kurir PDS ke Rumah",
    ],
  },
  {
    id: "bright_gas_12",
    name: "Bright Gas 12 Kg",
    tagline: "Andalan Keluarga & Pengusaha Kuliner",
    category: "household",
    image: "/images/products/bright-gas-12kg.png",
    tradeInAvailable: true,
    tradeInText: "Program Trade-In: Tukar 1 tabung Elpiji 12 kg biru lama ke Bright Gas 12 kg",
    description:
      "Varian terpopuler untuk kebutuhan memasak intensif rumah tangga dan bisnis F&B. Menjamin efisiensi energi dengan keamanan maksimal berkat Double Spindle Valve.",
    priceRef: "Rp 218.000",
    perdanaPrice: "Rp 585.000",
    color: "bg-pink-700 text-white",
    badgeColor: "bg-pink-50 text-[#E6007E] border-pink-200",
    borderColor: "border-pink-300",
    pdsDeliveryReady: true,
    specs: [
      "Berat Total Tabung ~27,1 kg (Netto 12 kg)",
      "Katup Ganda DSVS (2x Lebih Aman)",
      "Layanan Prioritas Pesan Antar PDS",
      "Kualitas Api Biru Bersih & Hemat Energi",
    ],
  },
];
