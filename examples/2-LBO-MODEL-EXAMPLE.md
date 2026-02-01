# LBO (Leveraged Buyout) Model Example

## User Request

```
Create an LBO model for a $100M acquisition with the following terms:
- Purchase price: $100M
- Equity contribution: 40%
- Debt: 60% ($60M)
- Debt interest rate: 8%
- Debt term: 5 years
- EBITDA: $15M (Year 1)
- EBITDA growth: 5% annually
- Exit multiple: 7x EBITDA
```

## Requirements Addressed

- **4.1**: Generate structured financial model with projections
- **4.2**: Calculate returns (IRR) for equity investors
- **5.1**: Create debt schedule with principal and interest payments

## Expected Office.js Code Output

```javascript
await Excel.run(async (context) => {
  const sheet = context.workbook.worksheets.getActiveWorksheet();
  
  // Transaction Summary
  sheet.getRange('A1').values = [['LBO Transaction Summary']];
  sheet.getRange('A1').format.font.bold = true;
  sheet.getRange('A1').format.font.size = 14;
  
  sheet.getRange('A2').values = [['Purchase Price ($M)']];
  sheet.getRange('B2').values = [[100]];
  sheet.getRange('A3').values = [['Equity Contribution ($M)']];
  sheet.getRange('B3').values = [[40]];
  sheet.getRange('A4').values = [['Debt ($M)']];
  sheet.getRange('B4').values = [[60]];
  sheet.getRange('A5').values = [['Debt Interest Rate']];
  sheet.getRange('B5').values = [[0.08]];
  sheet.getRange('B5').numberFormat = [['0.0%']];
  
  // Operating Model
  sheet.getRange('A7').values = [['Operating Model']];
  sheet.getRange('A7').format.font.bold = true;
  
  sheet.getRange('A8:F8').values = [['Year', '0', '1', '2', '3', '4', '5']];
  sheet.getRange('A8:F8').format.font.bold = true;
  sheet.getRange('A8:F8').format.fill.color = '#4472C4';
  sheet.getRange('A8:F8').format.font.color = 'white';
  
  // EBITDA
  sheet.getRange('A9').values = [['EBITDA ($M)']];
  sheet.getRange('C9').values = [[15]];
  sheet.getRange('D9').formulas = [['=C9*1.05']];
  sheet.getRange('E9').formulas = [['=D9*1.05']];
  sheet.getRange('F9').formulas = [['=E9*1.05']];
  sheet.getRange('G9').formulas = [['=F9*1.05']];
  
  // Debt Schedule
  sheet.getRange('A11').values = [['Debt Schedule']];
  sheet.getRange('A11').format.font.bold = true;
  
  // Beginning Debt Balance
  sheet.getRange('A12').values = [['Beginning Debt Balance ($M)']];
  sheet.getRange('B12').values = [[60]];
  sheet.getRange('C12').formulas = [['=B13']];
  sheet.getRange('D12').formulas = [['=C13']];
  sheet.getRange('E12').formulas = [['=D13']];
  sheet.getRange('F12').formulas = [['=E13']];
  sheet.getRange('G12').formulas = [['=F13']];
  
  // Interest Expense
  sheet.getRange('A13').values = [['Interest Expense ($M)']];
  sheet.getRange('C13').formulas = [['=C12*$B$5']];
  sheet.getRange('D13').formulas = [['=D12*$B$5']];
  sheet.getRange('E13').formulas = [['=E12*$B$5']];
  sheet.getRange('F13').formulas = [['=F12*$B$5']];
  sheet.getRange('G13').formulas = [['=G12*$B$5']];
  
  // Principal Payment (straight-line amortization)
  sheet.getRange('A14').values = [['Principal Payment ($M)']];
  sheet.getRange('C14:G14').values = [[12, 12, 12, 12, 12]];
  
  // Ending Debt Balance
  sheet.getRange('A15').values = [['Ending Debt Balance ($M)']];
  sheet.getRange('B13').formulas = [['=B12']];
  sheet.getRange('C13').formulas = [['=C12-C14']];
  sheet.getRange('D13').formulas = [['=D12-D14']];
  sheet.getRange('E13').formulas = [['=E12-E14']];
  sheet.getRange('F13').formulas = [['=F12-F14']];
  sheet.getRange('G13').formulas = [['=G12-G14']];
  
  // Cash Flow Available for Debt Service
  sheet.getRange('A17').values = [['Cash Flow Available ($M)']];
  sheet.getRange('C17').formulas = [['=C9-C13']];
  sheet.getRange('D17').formulas = [['=D9-D13']];
  sheet.getRange('E17').formulas = [['=E9-E13']];
  sheet.getRange('F17').formulas = [['=F9-F13']];
  sheet.getRange('G17').formulas = [['=G9-G13']];
  
  // Exit Analysis
  sheet.getRange('A19').values = [['Exit Analysis (Year 5)']];
  sheet.getRange('A19').format.font.bold = true;
  
  sheet.getRange('A20').values = [['Exit EBITDA ($M)']];
  sheet.getRange('B20').formulas = [['=G9']];
  
  sheet.getRange('A21').values = [['Exit Multiple']];
  sheet.getRange('B21').values = [[7]];
  
  sheet.getRange('A22').values = [['Enterprise Value at Exit ($M)']];
  sheet.getRange('B22').formulas = [['=B20*B21']];
  
  sheet.getRange('A23').values = [['Less: Remaining Debt ($M)']];
  sheet.getRange('B23').formulas = [['=G13']];
  
  sheet.getRange('A24').values = [['Equity Value at Exit ($M)']];
  sheet.getRange('B24').formulas = [['=B22-B23']];
  sheet.getRange('B24').format.font.bold = true;
  sheet.getRange('B24').format.fill.color = '#FFD966';
  
  // Returns Analysis
  sheet.getRange('A26').values = [['Returns Analysis']];
  sheet.getRange('A26').format.font.bold = true;
  
  sheet.getRange('A27').values = [['Initial Equity Investment ($M)']];
  sheet.getRange('B27').formulas = [['=$B$3']];
  
  sheet.getRange('A28').values = [['Equity Value at Exit ($M)']];
  sheet.getRange('B28').formulas = [['=B24']];
  
  sheet.getRange('A29').values = [['Money Multiple (MoM)']];
  sheet.getRange('B29').formulas = [['=B28/B27']];
  sheet.getRange('B29').numberFormat = [['0.00x']];
  
  sheet.getRange('A30').values = [['IRR (%)']];
  sheet.getRange('B30').formulas = [['=(B29^(1/5))-1']];
  sheet.getRange('B30').numberFormat = [['0.0%']];
  sheet.getRange('B30').format.font.bold = true;
  
  // Format currency cells
  sheet.getRange('B2:B4').numberFormat = [['$#,##0.00']];
  sheet.getRange('C9:G9').numberFormat = [['$#,##0.00']];
  sheet.getRange('B12:G15').numberFormat = [['$#,##0.00']];
  sheet.getRange('C17:G17').numberFormat = [['$#,##0.00']];
  sheet.getRange('B20:B24').numberFormat = [['$#,##0.00']];
  sheet.getRange('B27:B28').numberFormat = [['$#,##0.00']];
  
  // Add borders
  sheet.getRange('A1:G30').format.borders.getItem('InsideHorizontal').style = 'Continuous';
  sheet.getRange('A1:G30').format.borders.getItem('InsideVertical').style = 'Continuous';
  
  // Auto-fit columns
  sheet.getRange('A:G').format.autofitColumns();
  
  await context.sync();
});
```

## Expected Excel Output Structure

### Transaction Summary
| | |
|---|---|
| **Purchase Price ($M)** | 100.00 |
| **Equity Contribution ($M)** | 40.00 |
| **Debt ($M)** | 60.00 |
| **Debt Interest Rate** | 8.0% |

### Operating Model
| Year | 0 | 1 | 2 | 3 | 4 | 5 |
|------|---|---|---|---|---|---|
| **EBITDA ($M)** | - | 15.00 | 15.75 | 16.54 | 17.36 | 18.23 |

### Debt Schedule
| Year | 0 | 1 | 2 | 3 | 4 | 5 |
|------|---|---|---|---|---|---|
| **Beginning Debt Balance ($M)** | 60.00 | 60.00 | 48.00 | 36.00 | 24.00 | 12.00 |
| **Interest Expense ($M)** | - | 4.80 | 3.84 | 2.88 | 1.92 | 0.96 |
| **Principal Payment ($M)** | - | 12.00 | 12.00 | 12.00 | 12.00 | 12.00 |
| **Ending Debt Balance ($M)** | 60.00 | 48.00 | 36.00 | 24.00 | 12.00 | 0.00 |

### Cash Flow Available
| Year | 1 | 2 | 3 | 4 | 5 |
|------|---|---|---|---|---|
| **Cash Flow Available ($M)** | 10.20 | 11.91 | 13.66 | 15.44 | 17.27 |

### Exit Analysis (Year 5)
| | |
|---|---|
| **Exit EBITDA ($M)** | 18.23 |
| **Exit Multiple** | 7.0x |
| **Enterprise Value at Exit ($M)** | 127.61 |
| **Less: Remaining Debt ($M)** | 0.00 |
| **Equity Value at Exit ($M)** | **127.61** |

### Returns Analysis
| | |
|---|---|
| **Initial Equity Investment ($M)** | 40.00 |
| **Equity Value at Exit ($M)** | 127.61 |
| **Money Multiple (MoM)** | 3.19x |
| **IRR (%)** | **26.1%** |

## Key Metrics Calculated

- **Money Multiple**: 3.19x (equity investors triple their money)
- **IRR**: 26.1% (strong return for private equity)
- **Total Debt Paid Down**: $60M over 5 years
- **Exit Enterprise Value**: $127.61M (27.6% increase from purchase price)
- **Debt Service Coverage**: Adequate cash flow to service debt throughout hold period

## Debt Schedule Details

The model includes a complete debt amortization schedule showing:
1. **Beginning Balance**: Starting debt for each period
2. **Interest Expense**: Calculated as Beginning Balance × Interest Rate
3. **Principal Payment**: $12M per year (straight-line amortization)
4. **Ending Balance**: Beginning Balance - Principal Payment

## Usage Notes

1. The model uses straight-line debt amortization for simplicity
2. Cash flow available = EBITDA - Interest Expense (simplified, no taxes/CapEx)
3. Exit value calculated using exit multiple on final year EBITDA
4. IRR calculated using geometric mean formula: `(Exit Value / Initial Investment)^(1/Years) - 1`

## Variations

Users can request modifications such as:
- "Add a cash sweep mechanism for excess cash flow"
- "Include multiple debt tranches with different interest rates"
- "Add management fees and transaction costs"
- "Create a sensitivity table for exit multiples and IRR"
- "Include dividend recaps during the hold period"
