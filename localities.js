(function () {
  const RAW = [
    ["Bihar","Jagdeo Path",49577,12496,10],["Bihar","Bailey Road",29500,10970,9],["Bihar","Saguna More",36700,8450,10],["Bihar","Gola Road",25718,8632,8],["Bihar","Boring Road",47550,13400,10],["Bihar","Danapur",15000,6000,7],["Bihar","Khaugal Road",34900,7000,8],["Bihar","Rupaspur",9180,3800,6],["Bihar","Dakbungalow Road",51432,22042,10],["Bihar","Ashiana",24000,14700,9],["Bihar","Kankarbagh",62000,25000,10],["Bihar","Bypass",21200,11500,9],["Bihar","Shivala",3500,2400,5],
    ["Delhi","Greater Kailash",295000,97000,10],["Delhi","Lajpat Nagar",275000,73000,10],["Delhi","Sarvodya Enclave",175000,86500,9],["Delhi","Dwarka",100800,46875,8],["Delhi","Rohini",55000,44090,7],["Delhi","Vasaant Vihar",0,145000,10],["Delhi","Vasant Kunj",0,52000,8],["Delhi","Gurgaon",140000,36475,9],["Delhi","Saket",101100,95400,8],["Delhi","Karol Bagh",78560,40450,8],["Delhi","Defence Colony",170000,146000,10],["Delhi","Mayur Vihar",111000,44400,8],
    ["Uttar Pradesh","Gomti Nagar",25000,12000,8],["Uttar Pradesh","Gomti Nagar Extension",15000,11000,6],["Uttar Pradesh","Indira Nagar",17500,8000,6],["Uttar Pradesh","Aliganj",19000,10570,7],["Uttar Pradesh","Indira Nagar",17600,11000,7],["Uttar Pradesh","Faizabad",16500,9000,6],["Uttar Pradesh","Kalyanpur",22470,9000,7],["Uttar Pradesh","Kakadeo",23000,14200,7],["Uttar Pradesh","Civil Lines Prayagraj",39280,33670,10],["Uttar Pradesh","Jaunpur",7000,5000,5],["Uttar Pradesh","Tagore Town",24690,21325,8],["Uttar Pradesh","George Town",44900,19640,9],["Uttar Pradesh","Ayodhya",6700,2700,5],["Uttar Pradesh","Sultanpur Road",14250,10500,7],["Uttar Pradesh","Hazratganj",16000,11000,8],["Uttar Pradesh","Indirapuram",34575,26500,10],["Uttar Pradesh","Krishna Nagar",13500,7500,7],["Uttar Pradesh","Ashiyana",12500,8000,6],["Uttar Pradesh","Rawatpur",21000,10000,8],["Uttar Pradesh","Jankipuram",7000,4000,6],["Uttar Pradesh","Rajendra Nagar",30864,20840,10],["Uttar Pradesh","LDA Colony",13550,7000,7],["Uttar Pradesh","Raibareilly Road",9430,7200,6],["Uttar Pradesh","Omaxe City",9000,6750,6],["Uttar Pradesh","Shashtri Nagar",20202,14000,9],["Uttar Pradesh","Lanka",44500,17500,10],["Uttar Pradesh","Sigra",45000,25000,10],["Uttar Pradesh","Chitaipur",8850,6000,6],
    ["West Bengal","Biddhananagar (Salt Lake)",20830,16570,8],["West Bengal","New Town",17240,10588,8],["West Bengal","Rajarhat",15600,9790,7],
    ["Madhya Pradesh","Vijay Nagar",27000,14000,9],["Madhya Pradesh","Nipania",35700,21500,10],["Madhya Pradesh","Rau",23500,6000,8],["Madhya Pradesh","Bicholi Mardana",24600,9000,8],["Madhya Pradesh","Super Corridor",7000,6000,5],["Madhya Pradesh","Kolar Road",22500,7500,7],["Madhya Pradesh","Arera",54500,25000,10],["Madhya Pradesh","Hoshangabad",11000,4500,7],["Madhya Pradesh","Mp Nagar",49980,22000,10],["Madhya Pradesh","Gautamnagar",22500,13500,8],["Madhya Pradesh","Palasia",37800,27500,9],["Madhya Pradesh","Sudama Nagar",18500,12500,8],["Madhya Pradesh","Bypass Road",20000,7500,7],["Madhya Pradesh","AB Road",10000,5500,6],["Madhya Pradesh","Ring Road",22000,13000,8],["Madhya Pradesh","MR 10",20000,11500,7],["Madhya Pradesh","MR 11",17500,10000,7],["Madhya Pradesh","Rajendra Nagar",15000,10000,6],["Madhya Pradesh","Bengali Square",27500,14500,9],["Madhya Pradesh","Shahpura",27000,10000,9],["Madhya Pradesh","Rohit Nagar",16500,9000,8],["Madhya Pradesh","Salaiya",15000,9500,8],["Madhya Pradesh","City Centre",55000,15000,10],["Madhya Pradesh","Morar",16000,7700,7],["Madhya Pradesh","Sachin Tendulkar Road",37500,13500,9],["Madhya Pradesh","Govindpuri",50000,20000,10],["Madhya Pradesh","Patel Nagar",40000,17500,10],["Madhya Pradesh","Freeganj",47500,13000,10],["Madhya Pradesh","Napier Town",22500,13250,8],["Madhya Pradesh","Wright Town",18000,9000,7],
    ["Rajasthan","Vaishali Nagar",26050,15700,8],["Rajasthan","Rangoli Garden",20220,11500,7],["Rajasthan","Ajmer Road",39350,12500,9],["Rajasthan","Mansarovar",30800,11200,9],["Rajasthan","Jagatpura",28090,9200,8],["Rajasthan","Malviya Nagar",43800,20000,10],["Rajasthan","Tonk Road",44900,20220,10],["Rajasthan","Baki Road",25200,12000,8],["Rajasthan","Raja Park",75000,33700,10],["Rajasthan","Tilak Nagar",29700,20000,8],["Rajasthan","Shyam Nagar",28100,19660,8],["Rajasthan","Pratap Nagar",24700,10100,8],["Rajasthan","Fatehpura",25000,9000,7],["Rajasthan","Hiran Magri",20000,6000,6],["Rajasthan","Talwandi",25000,7000,6],["Rajasthan","Rajeev Gandhi Nagar",11200,9000,5],["Rajasthan","Shashtri Nagar",32000,16853,9],["Rajasthan","Sadarpura",83000,22470,10],["Rajasthan","Pal Road",47752,15730,10],["Rajasthan","Ratanada",25280,12360,8],["Rajasthan","Basni",38200,16850,9],["Rajasthan","Vigyan Nagar",16700,10416,7],["Rajasthan","C Scheme",50700,33700,10],["Rajasthan","Jawahar Nagar",30900,17000,10],["Rajasthan","Kunhari",6700,4000,5],["Rajasthan","Panchsheel Nagar",22471,11235,8],["Rajasthan","Civil Lines",44940,19660,10]
  ];

  const DATA = RAW.map(function (row) {
    return {
      State: row[0],
      Locality: row[1],
      Commercial: row[2],
      Residential: row[3],
      Prime_level: row[4]
    };
  });

  const STATE_OPTIONS = ["Bihar", "Rajasthan", "Madhya Pradesh", "Delhi", "Uttar Pradesh", "West Bengal"];
  const STATE_ALIASES = {
    "bihar": "Bihar",
    "delhi": "Delhi",
    "gurgaon": "Delhi",
    "up": "Uttar Pradesh",
    "uttar pradesh": "Uttar Pradesh",
    "west bengal": "West Bengal",
    "bengal": "West Bengal",
    "mp": "Madhya Pradesh",
    "madhya pradesh": "Madhya Pradesh",
    "rajasthan": "Rajasthan"
  };

  window.PropScanData = { DATA, STATE_OPTIONS, STATE_ALIASES };
})();
