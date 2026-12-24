/** Files for the viewers of tables and JSON. */
export const STOCK_CSV = `Name,State,Count,Price,Note
Coffee beans,In stock,12,8.50,"Dark, from two farms"
Paper filters,Ordered,0,3.20,
Oat milk,Sold out,0,2.40,"Opened, keep cold.
Good for three days"
Sugar,In stock,"1,200",0.90,"The ""brown"" one"
Cups,In stock,340,1.10,
`;

export const LARGE_CSV = [
  'Order,Day,Customer,Total',
  ...Array.from({ length: 50_000 }, (_, i) =>
    [
      `R-${String(i + 1).padStart(5, '0')}`,
      `2026-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')}`,
      ['Aoi Tanaka', 'Ben Okafor', 'Chloé Martin'][i % 3],
      ((i * 37) % 9000) / 100,
    ].join(','),
  ),
].join('\n');

export const ORDER_JSON = `{
  "id": 90071992547409931234,
  "paid": true,
  "customer": { "name": "Aoi Tanaka", "email": "aoi@example.com", "phone": null },
  "items": [
    { "name": "Coffee beans", "count": 2, "price": 8.50 },
    { "name": "Paper filters", "count": 1, "price": 3.20 }
  ],
  "note": "Please ring twice.\\nThe bell is quiet.",
  "tags": []
}
`;

export const LARGE_JSON = JSON.stringify({
  sensor: 'roof',
  readings: Array.from({ length: 20_000 }, (_, i) => ({ minute: i, degrees: (i % 240) / 10 })),
});

export const LOG_LINES = `{"time":"08:00:12","level":"info","message":"Shop opened"}
{"time":"08:03:40","level":"info","message":"Order 1 paid","order":{"id":1,"total":17}}
{"time":"08:04:02","level":"error","message":"The printer has no paper"}
`;
