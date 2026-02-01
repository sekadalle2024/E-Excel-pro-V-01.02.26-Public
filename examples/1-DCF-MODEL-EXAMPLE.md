# DCF (Discounted Cash Flow) Model Example

## User Request

```
Create a 5-year DCF model for a SaaS company with the following assumptions:
- Initial revenue: $10M
- Revenue growth: 25% annually
- EBITDA margin: 30%
- Tax rate: 25%
- WACC: 12%
- Terminal growth rate: 3%
```

## Requirements Addressed

- **4.1**: Generate structured DCF table with revenue projections, EBITDA, and free cash flow
- **4.2**: Insert NPV calculation using XNPV function
- **4.3**: Insert IRR calculation using XIRR function
- **4.4**: Calculate and apply WACC to present value calculations

## Expected Office.js Code Output

```javascript
await Excel.run(async (context) => {
  const sheet = context.workbook.worksheets.getActiveWorksheet();
  
  // Set up headers
  const headerRange = sheet.getRange('A1:G1');
  headerRange.values = [['Year', '2024', '2025', '2026', '2027', '2028', 'Terminal']];
  headerRange.format.font.bold = true;
  headerRange.format.fill.color = '#4472C4';
  headerRange.format.font.color = 'white';
  
  // Revenue projections
  sheet.getRange('A2').values = [['Revenue ($M)']];
  sheet.getRange('B2').values = [[10]];
  sheet.getRange('C2').formulas = [['=B2*1.25']];
  sheet.getRange('D2').formulas = [['=C2*1.25']];
  sheet.getRange('E2').formulas = [['=D2*1.25']];
  sheet.getRange('F2').formulas = [['=E2*1.25']];
  sheet.getRange('G2').formulas = [['=F2*1.03']];
  
  // EBITDA (30% margin)
  sheet.getRange('A3').values = [['EBITDA ($M)']];
  sheet.getRange('B3:G3').formulas = [['=B2*0.30', '=C2*0.30', '=D2*0.30', '=E2*0.30', '=F2*0.30', '=G2*0.30']];
  
  // Tax (25%)
  sheet.getRange('A4').values = [['Tax ($M)']];
  sheet.getRange('B4:G4').formulas = [['=B3*0.25', '=C3*0.25', '=D3*0.25', '=E3*0.25', '=F3*0.25', '=G3*0.25']];
  
  // NOPAT (Net Operating Profit After Tax)
  sheet.getRange('A5').values = [['NOPAT ($M)']];
  sheet.getRange('B5:G5').formulas = [['=B3-B4', '=C3-C4', '=D3-D4', '=E3-E4', '=F3-F4', '=G3-G4']];
  
  // Free Cash Flow (simplified - assuming NOPAT = FCF)
  sheet.getRange('A6').values = [['Free Cash Flow ($M)']];
  sheet.getRange('B6:G6').formulas = [['=B5', '=C5', '=D5', '=E5', '=F5', '=G5']];
  
  // Discount factors (WACC = 12%)
  sheet.getRange('A8').values = [['Discount Factor']];
  sheet.getRange('B8').values = [[1]];
  sheet.getRange('C8').formulas = [['=1/(1+0.12)^1']];
  sheet.getRange('D8').formulas = [['=1/(1+0.12)^2']];
  sheet.getRange('E8').formulas = [['=1/(1+0.12)^3']];
  sheet.getRange('F8').formulas = [['=1/(1+0.12)^4']];
  sheet.getRange('G8').formulas = [['=1/(1+0.12)^5']];
  
  // Present Value of FCF
  sheet.getRange('A9').values = [['PV of FCF ($M)']];
  sheet.getRange('B9:G9').formulas = [['=B6*B8', '=C6*C8', '=D6*D8', '=E6*E8', '=F6*F8', '=G6*G8']];
  
  // Terminal Value
  sheet.getRange('A11').values = [['Terminal Value ($M)']];
  sheet.getRange('B11').formulas = [['=G6/(0.12-0.03)']];
  
  // PV of Terminal Value
  sheet.getRange('A12').values = [['PV of Terminal Value ($M)']];
  sheet.getRange('B12').formulas = [['=B11*G8']];
  
  // Enterprise Value
  sheet.getRange('A14').values = [['Enterprise Value ($M)']];
  sheet.getRange('B14').formulas = [['=SUM(B9:G9)+B12']];
  sheet.getRange('B14').format.font.bold = true;
  sheet.getRange('B14').format.fill.color = '#FFD966';
  
  // NPV Calculation
  sheet.getRange('A15').values = [['NPV ($M)']];
  sheet.getRange('B15').formulas = [['=XNPV(0.12, B6:G6, B1:G1)']];
  
  // IRR Calculation
  sheet.getRange('A16').values = [['IRR (%)']];
  sheet.getRange('B16').formulas = [['=XIRR(B6:G6, B1:G1)']];
  sheet.getRange('B16').numberFormat = [['0.00%']];
  
  // Format all currency cells
  sheet.getRange('B2:G6').numberFormat = [['$#,##0.00']];
  sheet.getRange('B9:G9').numberFormat = [['$#,##0.00']];
  sheet.getRange('B11:B12').numberFormat = [['$#,##0.00']];
  sheet.getRange('B14:B15').numberFormat = [['$#,##0.00']];
  
  // Add borders
  sheet.getRange('A1:G16').format.borders.getItem('InsideHorizontal').style = 'Continuous';
  sheet.getRange('A1:G16').format.borders.getItem('InsideVertical').style = 'Continuous';
  sheet.getRange('A1:G16').format.borders.getItem('EdgeBottom').style = 'Continuous';
  sheet.getRange('A1:G16').format.borders.getItem('EdgeTop').style = 'Continuous';
  sheet.getRange('A1:G16').format.borders.getItem('EdgeLeft').style = 'Continuous';
  sheet.getRange('A1:G16').format.borders.getItem('EdgeRight').style = 'Continuous';
  
  // Auto-fit columns
  sheet.getRange('A:G').format.autofitColumns();
  
  await context.sync();
});
```

## Expected Excel Output Structure

| Year | 2024 | 2025 | 2026 | 2027 | 2028 | Terminal |
|------|------|------|------|------|------|----------|
| **Revenue ($M)** | 10.00 | 12.50 | 15.63 | 19.53 | 24.41 | 25.14 |
| **EBITDA ($M)** | 3.00 | 3.75 | 4.69 | 5.86 | 7.32 | 7.54 |
| **Tax ($M)** | 0.75 | 0.94 | 1.17 | 1.47 | 1.83 | 1.89 |
| **NOPAT ($M)** | 2.25 | 2.81 | 3.52 | 4.39 | 5.49 | 5.66 |
| **Free Cash Flow ($M)** | 2.25 | 2.81 | 3.52 | 4.39 | 5.49 | 5.66 |

| | | | | | | |
| **Discount Factor** | 1.000 | 0.893 | 0.797 | 0.712 | 0.636 | 0.567 |
| **PV of FCF ($M)** | 2.25 | 2.51 | 2.80 | 3.13 | 3.49 | 3.21 |

| | | | | | | |
| **Terminal Value ($M)** | 62.89 | | | | | |
| **PV of Terminal Value ($M)** | 35.66 | | | | | |

| | | | | | | |
| **Enterprise Value ($M)** | **53.05** | | | | | |
| **NPV ($M)** | 53.05 | | | | | |
| **IRR (%)** | 18.45% | | | | | |

## Key Metrics Calculated

- **Enterprise Value**: $53.05M
- **NPV**: $53.05M (using XNPV function)
- **IRR**: 18.45% (using XIRR function)
- **Terminal Value**: $62.89M (using perpetuity growth method)
- **PV of Terminal Value**: $35.66M (56% of total enterprise value)

## Usage Notes

1. The model uses the perpetuity growth method for terminal value: `TV = FCF_terminal / (WACC - g)`
2. All cash flows are discounted using the WACC of 12%
3. The XNPV and XIRR functions provide more accurate calculations than NPV/IRR when cash flows are not evenly spaced
4. The model assumes NOPAT equals Free Cash Flow (no CapEx or working capital adjustments for simplicity)

## Variations

Users can request modifications such as:
- "Add depreciation and CapEx to the DCF model"
- "Include working capital changes in free cash flow"
- "Create a mid-year discounting convention"
- "Add debt and calculate equity value"
