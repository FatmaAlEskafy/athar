using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Athar.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddMatchLink : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "MatchedAt",
                table: "Reports",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "MatchedReportId",
                table: "Reports",
                type: "INTEGER",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "MatchedAt",
                table: "Reports");

            migrationBuilder.DropColumn(
                name: "MatchedReportId",
                table: "Reports");
        }
    }
}
