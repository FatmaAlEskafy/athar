using Athar.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Athar.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {
    }

    public DbSet<User> Users => Set<User>();

    public DbSet<Report> Reports => Set<Report>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>(entity =>
        {
            entity.HasIndex(u => u.Email).IsUnique();
            entity.Property(u => u.FullName).HasMaxLength(120).IsRequired();
            entity.Property(u => u.Email).HasMaxLength(200).IsRequired();
            entity.Property(u => u.PasswordHash).HasMaxLength(500).IsRequired();
            entity.Property(u => u.Role).HasConversion<string>().HasMaxLength(20);
        });

        modelBuilder.Entity<Report>(entity =>
        {
            entity.HasIndex(r => r.ReportNumber).IsUnique();
            entity.HasIndex(r => r.Status);
            entity.HasIndex(r => r.Type);
            entity.HasIndex(r => r.Governorate);

            entity.Property(r => r.ReportNumber).HasMaxLength(20).IsRequired();
            entity.Property(r => r.ChildName).HasMaxLength(120).IsRequired();
            entity.Property(r => r.Governorate).HasMaxLength(60).IsRequired();
            entity.Property(r => r.Area).HasMaxLength(120).IsRequired();
            entity.Property(r => r.Description).HasMaxLength(2000);
            entity.Property(r => r.Clothing).HasMaxLength(500);
            entity.Property(r => r.ReporterName).HasMaxLength(120).IsRequired();
            entity.Property(r => r.ReporterPhone).HasMaxLength(30).IsRequired();
            entity.Property(r => r.ReporterRelation).HasMaxLength(60);
            entity.Property(r => r.PhotoPath).HasMaxLength(300);
            entity.Property(r => r.IncidentTime).HasMaxLength(20);
            entity.Property(r => r.ReviewNote).HasMaxLength(1000);

            entity.Property(r => r.Type).HasConversion<string>().HasMaxLength(20);
            entity.Property(r => r.Status).HasConversion<string>().HasMaxLength(20);
            entity.Property(r => r.Gender).HasConversion<string>().HasMaxLength(20);

            entity.HasOne(r => r.ReviewedBy)
                .WithMany()
                .HasForeignKey(r => r.ReviewedByUserId)
                .OnDelete(DeleteBehavior.SetNull);
        });
    }
}
