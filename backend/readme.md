## ROUTE
-- IT DEPT ---> LAST GATE
-- 1>LAT-LAN IT DEPT,GUIST,GU MARKET,.........LAST GATE 
-- HASH TABLE --> LAT,LAN (DOUBLE)--->STRING LOCATION

## DRIVER
--SEND LOCATION {type:"location",lat:"12.34.12",long:"76.34.54"}
-- backend sends {type:"location_update",lat:"12.34.12",long:"76.34.54"}

## user fe
table store

if(b.lat == t.lat && b.long ==t.long){
    setCurrLoc(b.lat)
}