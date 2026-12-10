using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Athar.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddReportPhotoPaths : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "PhotoPathsJson",
                table: "Reports",
                type: "TEXT",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "PhotoPathsJson",
                table: "Reports");
        }
    }
}
