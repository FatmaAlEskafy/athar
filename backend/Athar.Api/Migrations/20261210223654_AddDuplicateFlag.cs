using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Athar.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddDuplicateFlag : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "DuplicateOfReportId",
                table: "Reports",
                type: "INTEGER",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "DuplicateScore",
                table: "Reports",
                type: "INTEGER",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "DuplicateOfReportId",
                table: "Reports");

            migrationBuilder.DropColumn(
                name: "DuplicateScore",
                table: "Reports");
        }
    }
}
