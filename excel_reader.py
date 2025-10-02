#!/usr/bin/env python3
"""
Excel Reader for Fantasy Hockey Draft Application
Extracts data from The Athletic's fantasy hockey projections Excel file
"""

import pandas as pd
import json
import sys
from pathlib import Path

def read_excel_file(excel_path):
    """Read the Excel file and extract all sheets"""
    try:
        # Read all sheets
        excel_file = pd.ExcelFile(excel_path)
        sheets = {}

        print(f"Found sheets: {excel_file.sheet_names}")

        for sheet_name in excel_file.sheet_names:
            try:
                df = pd.read_excel(excel_path, sheet_name=sheet_name)
                sheets[sheet_name] = df
                print(f"✓ Read sheet '{sheet_name}': {len(df)} rows, {len(df.columns)} columns")
            except Exception as e:
                print(f"✗ Error reading sheet '{sheet_name}': {e}")

        return sheets
    except Exception as e:
        print(f"Error reading Excel file: {e}")
        return None

def analyze_the_list_sheet(df):
    """Analyze 'The List' sheet structure"""
    print("\n=== THE LIST SHEET ANALYSIS ===")
    print(f"Shape: {df.shape}")
    print(f"Columns: {list(df.columns)}")

    # Show first few rows
    print("\nFirst 5 rows:")
    print(df.head())

    # Check for key columns we expect
    expected_columns = ['Name', 'Team', 'Pos', 'GP', 'G', 'A', 'PTS', 'PPP', 'SOG']
    found_columns = []

    for col in expected_columns:
        matches = [c for c in df.columns if col.lower() in str(c).lower()]
        if matches:
            found_columns.append((col, matches[0]))

    print(f"\nFound expected columns: {found_columns}")
    return found_columns

def export_to_json(sheets, output_dir):
    """Export sheets to JSON files"""
    output_path = Path(output_dir)
    output_path.mkdir(exist_ok=True)

    for sheet_name, df in sheets.items():
        # Clean sheet name for filename
        clean_name = sheet_name.replace(' ', '_').replace('/', '_')
        json_path = output_path / f"{clean_name}.json"

        try:
            # Convert DataFrame to JSON-serializable format
            df_clean = df.fillna('')  # Replace NaN with empty strings
            data = df_clean.to_dict('records')

            with open(json_path, 'w') as f:
                json.dump(data, f, indent=2, default=str)

            print(f"✓ Exported {sheet_name} to {json_path}")
        except Exception as e:
            print(f"✗ Error exporting {sheet_name}: {e}")

def main():
    excel_path = "2025-26-Fantasy-Projections-Yahoo-2.xlsx"

    if not Path(excel_path).exists():
        print(f"Error: Excel file '{excel_path}' not found")
        return

    print(f"Reading Excel file: {excel_path}")
    sheets = read_excel_file(excel_path)

    if not sheets:
        print("Failed to read Excel file")
        return

    # Focus on 'The List' sheet
    if 'The List' in sheets:
        analyze_the_list_sheet(sheets['The List'])
    else:
        # Look for similar sheet names
        list_sheets = [name for name in sheets.keys() if 'list' in name.lower()]
        if list_sheets:
            print(f"Found potential list sheets: {list_sheets}")
            analyze_the_list_sheet(sheets[list_sheets[0]])

    # Export all sheets to JSON
    export_to_json(sheets, "extracted_data")

    print("\n=== EXTRACTION COMPLETE ===")
    print("Next steps:")
    print("1. Review the extracted JSON files")
    print("2. Update scoring settings to match your league")
    print("3. Build the draft application")

if __name__ == "__main__":
    main()